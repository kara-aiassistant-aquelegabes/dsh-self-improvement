/**
 * The learning store: Markdown files plus an in-memory index.
 *
 * Three files share one block grammar (see `parse.js`): LEARNINGS.md for
 * lessons, ERRORS.md for tool and command failures, PROMOTIONS.md for the
 * ledger of rules that were taken out of the store and into the agent's
 * behaviour. The index is rebuilt from the files on every load and after every
 * external change, so `index.json` is a cache and never a source of truth.
 *
 * Recurrence is the point of the format. An entry carries a `Pattern` slug and
 * three counters; logging the same pattern again updates that entry instead of
 * appending a near duplicate, which is what makes a rule promotable after the
 * third sighting rather than after the third paragraph.
 *
 * @module dsh-self-improvement/store
 */

import fs from 'node:fs';
import path from 'node:path';
import { TRAILER, fileHeader, parseDocument, removeBlock, renderEntry, replaceBlock } from './parse.js';
import { LockError, withLock } from './lock.js';
import { dateStamp, dayStamp, daysBetween, nextId, nowIso } from './ids.js';
import type {
  EntryPatch,
  EntryRow,
  LogInput,
  LogResult,
  LoggerLike,
  MergeResult,
  OpenStoreOptions,
  ParsedBlock,
  PromotionThreshold,
  ProposalInput,
  SearchQuery,
  StoreEntry,
  StoreLike,
  StoreLimits,
  StoreStats,
} from './types.js';

/** The three documents, their id prefix and their purpose line. */
export const KINDS = {
  learning: {
    file: 'LEARNINGS.md',
    prefix: 'LRN',
    title: 'Learnings',
    purpose:
      'Lessons captured during sessions: corrections, knowledge gaps, best practices, capability gaps and environment facts. One block per pattern.',
  },
  error: {
    file: 'ERRORS.md',
    prefix: 'ERR',
    title: 'Errors',
    purpose:
      'Tool and command failures, with the exact error text and the fix that worked. One block per failure signature.',
  },
  promotion: {
    file: 'PROMOTIONS.md',
    prefix: 'PMO',
    title: 'Promotions',
    purpose:
      'The ledger of rules promoted out of the store into AGENTS.md, a skill or a memory file. A promotion is applied by a person, never by this plugin alone.',
  },
};

/** A store document kind: `learning`, `error` or `promotion`. */
export type StoreKind = keyof typeof KINDS;

/** One cached document: file text, parsed blocks, mtime and size. */
interface CachedDoc {
  text: string;
  blocks: ParsedBlock[];
  mtimeMs: number;
  sizeBytes: number;
}

/** A patch merged into a block: flat fields and/or prose sections. */
interface MergePatch {
  fields?: Record<string, unknown>;
  sections?: Record<string, unknown>;
}

/** A block ready to render: `extra`/`raw` default when freshly built. */
interface RenderableBlock {
  id: string;
  type: string;
  fields: Record<string, string | undefined>;
  sections: Record<string, string>;
  extra?: string[];
  raw?: string;
}

/** The `code` of a thrown filesystem error, when it carries one. */
function errorCode(error: unknown): unknown {
  return error !== null && typeof error === 'object' && 'code' in error ? (error as { code?: unknown }).code : undefined;
}

/** Thrown for anything the caller could have prevented. */
export class StoreError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'StoreError';
    this.code = code;
  }
}

/** Statuses an entry may hold. `approved` is a judge or a person saying the lesson is real. */
export const STATUSES = ['pending', 'approved', 'resolved', 'promoted', 'wont-fix'];
/** Types an entry may hold. */
export const TYPES = ['correction', 'knowledge-gap', 'best-practice', 'capability-gap', 'environment'];
/** How an entry is meant to be used. */
export const MEMORY_ROLES = ['lesson', 'directive', 'failure', 'profile'];
/** Priorities, lowest to highest. */
export const PRIORITIES = ['low', 'medium', 'high', 'critical'];
/** Promotion states. */
export const PROMOTION_STATES = ['pending', 'proposed', 'approved', 'applied', 'rejected', 'verified'];

/** Parse an integer field, treating anything unparseable as zero. */
const int = (value: unknown): number => {
  const n = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Normalize a slug: lower case, runs of anything else collapse to one hyphen.
 */
export function slug(value: unknown, max = 64): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '');
}

/**
 * Open the store.
 *
 * `options.dir` is the absolute store directory; `options.redact` is the
 * scrubber applied to every field.
 */
export function openStore(options: OpenStoreOptions): StoreLike {
  const dir = path.resolve(options.dir);
  const limits: StoreLimits = { maxEntryChars: 8000, maxFileBytes: 2_000_000, ...(options.limits ?? {}) };
  const threshold: PromotionThreshold = {
    minCount: 3,
    minTasks: 2,
    windowDays: 30,
    reviewAfterDays: 30,
    ...(options.promotion ?? {}),
  };
  const redact: (text: string) => string = typeof options.redact === 'function' ? options.redact : (text: string) => text;
  const logger: LoggerLike | undefined = options.logger;

  /** Per-kind in-memory copy: file text, parsed blocks, mtime and size. */
  const state = new Map<StoreKind, CachedDoc>();
  /** id -> block */
  const byId = new Map<string, ParsedBlock>();
  /** `${pattern}\u0000${scope}` -> block */
  const byPattern = new Map<string, ParsedBlock>();
  let queue: Promise<unknown> = Promise.resolve();
  let lastWrite = '';

  const paths = {
    learning: path.join(dir, KINDS.learning.file),
    error: path.join(dir, KINDS.error.file),
    promotion: path.join(dir, KINDS.promotion.file),
    index: path.join(dir, 'index.json'),
    backups: path.join(dir, 'backups'),
  };

  /** Serialize every write. Two tool calls in one step must not interleave. */
  function lock<T>(fn: () => T): Promise<T> {
    const run = queue.then(fn, fn);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  /** Create the store directory and files on first use, then read each kind. */
  function ensure(): Record<string, string> {
    fs.mkdirSync(dir, { recursive: true });
    for (const [kind, spec] of Object.entries(KINDS)) {
      const file = path.join(dir, spec.file);
      if (!fs.existsSync(file)) {
        fs.writeFileSync(file, fileHeader(spec.title, spec.purpose));
      }
      // `Object.entries` widens the kind key to string; the keys come from KINDS itself.
      if (state.get(kind as StoreKind) === undefined) read(kind as StoreKind);
    }
    return paths;
  }

  /** Read one kind from disk, replacing its cached copy. */
  function read(kind: StoreKind): string {
    const spec = KINDS[kind];
    const file = path.join(dir, spec.file);
    let text = '';
    let stat: fs.Stats;
    try {
      stat = fs.statSync(file);
      text = fs.readFileSync(file, 'utf8');
    } catch (error) {
      if (errorCode(error) !== 'ENOENT') throw error;
      text = fileHeader(spec.title, spec.purpose);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, text);
      stat = fs.statSync(file);
    }
    state.set(kind, {
      text,
      // Boundary: `parse.js` is untyped JS returning ParsedBlock-shaped blocks.
      blocks: parseDocument(text).blocks as ParsedBlock[],
      mtimeMs: stat.mtimeMs,
      sizeBytes: stat.size,
    });
    reindex();
    return text;
  }

  /** Rebuild the id and pattern maps from every cached document. */
  function reindex(): void {
    byId.clear();
    byPattern.clear();
    for (const kind of Object.keys(KINDS)) {
      const cached = state.get(kind as StoreKind);
      if (cached === undefined) continue;
      for (const block of cached.blocks) {
        if (block.id.length === 0) continue;
        byId.set(block.id, block);
        const key = patternKey(block);
        if (key.length > 0 && !byPattern.has(key)) byPattern.set(key, block);
      }
    }
  }

  /**
   * Reload any file that changed on disk (a person editing, another process).
   * Cheap: one `stat` per file, no read unless the stamp moved.
   */
  function refresh(): void {
    for (const [kind, spec] of Object.entries(KINDS)) {
      const kindName = kind as StoreKind;
      const file = path.join(dir, spec.file);
      const cached = state.get(kindName);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(file);
      } catch {
        read(kindName);
        continue;
      }
      if (cached === undefined || cached.mtimeMs !== stat.mtimeMs || cached.sizeBytes !== stat.size) read(kindName);
    }
  }

  /** Copy a file into `backups/` before it is rewritten, keeping the last 20. */
  function backup(kind: StoreKind): void {
    const file = path.join(dir, KINDS[kind].file);
    if (!fs.existsSync(file)) return;
    fs.mkdirSync(paths.backups, { recursive: true });
    const stamp = nowIso().replace(/[:.]/g, '-');
    fs.copyFileSync(file, path.join(paths.backups, `${KINDS[kind].file}.${stamp}.md`));
    const kept = fs
      .readdirSync(paths.backups)
      .filter((name) => name.startsWith(`${KINDS[kind].file}.`))
      .sort();
    for (const name of kept.slice(0, Math.max(0, kept.length - 20))) {
      try {
        fs.unlinkSync(path.join(paths.backups, name));
      } catch {
        /* a backup that cannot be pruned is not worth failing the write */
      }
    }
  }

  /** Write through a temp file in the same directory, then rename. */
  function write(kind: StoreKind, text: string): void {
    const file = path.join(dir, KINDS[kind].file);
    const bytes = Buffer.byteLength(text, 'utf8');
    if (bytes > limits.maxFileBytes) {
      throw new StoreError(
        'limit',
        `${KINDS[kind].file} would grow to ${bytes} bytes, above the ${limits.maxFileBytes} byte limit. Resolve or delete entries, or raise limits.maxFileBytes.`,
      );
    }
    backup(kind);
    const tmp = `${file}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    fs.writeFileSync(tmp, text);
    fs.renameSync(tmp, file);
    state.delete(kind);
    read(kind);
    lastWrite = nowIso();
  }

  /** The kind whose id prefix matches `id`, if any. */
  function kindPrefixOf(id: unknown): StoreKind | undefined {
    const prefix = String(id).slice(0, 3);
    for (const [kind, spec] of Object.entries(KINDS)) {
      if (spec.prefix === prefix) return kind as StoreKind;
    }
    return undefined;
  }

  /** The kind of an entry id, failing when the prefix is not a known one. */
  function kindOf(id: string): StoreKind {
    const kind = kindPrefixOf(id);
    if (kind === undefined) {
      throw new StoreError('invalid', `unknown entry id "${id}": expected a prefix of LRN, ERR or PMO`);
    }
    return kind;
  }

  /** The recurrence key of a block: slug pattern plus scope. */
  function patternKey(block: ParsedBlock): string {
    const pattern = slug(block?.fields?.pattern ?? '');
    if (pattern.length === 0) return '';
    return `${pattern}\u0000${block?.fields?.scope ?? 'global'}`;
  }

  /** Merge a field patch into a block and render it. */
  function merge<T extends { fields: Record<string, string>; sections: Record<string, string> }>(block: T, patch: MergePatch): T {
    const fields = { ...block.fields };
    const sections = { ...block.sections };
    for (const [key, value] of Object.entries(patch.fields ?? {})) {
      if (value === undefined) continue;
      fields[key] = redact(String(value)).trim();
    }
    for (const [key, value] of Object.entries(patch.sections ?? {})) {
      if (value === undefined) continue;
      sections[key] = redact(String(value)).trim();
    }
    for (const key of Object.keys(fields)) {
      if (String(fields[key]).length === 0) delete fields[key];
    }
    // The spread keeps the caller's block shape (full ParsedBlock in the
    // update paths, a field/sections-only literal in `logRaw`).
    return { ...block, fields, sections } as T;
  }

  /** The character size the entry limit counts: prose plus fields. */
  function sizeOf(entry: { fields?: Record<string, string>; sections?: Record<string, string> }): number {
    const prose = Object.values(entry.sections ?? {}).join('\n');
    const meta = Object.values(entry.fields ?? {}).join('\n');
    return prose.length + meta.length;
  }

  /** Fail when an entry would exceed the configured character limit. */
  function assertSize(entry: { fields?: Record<string, string>; sections?: Record<string, string> }): void {
    const size = sizeOf(entry);
    if (size > limits.maxEntryChars) {
      throw new StoreError(
        'limit',
        `entry is ${size} characters, above the ${limits.maxEntryChars} character limit. Shorten Details or Action.`,
      );
    }
  }

  /**
   * Find the promotion that still governs a pattern, if any.
   */
  function livePromotion(key: string): ParsedBlock | undefined {
    const pattern = key.split('\u0000')[0];
    for (const block of byId.values()) {
      if (block.type !== 'promotion') continue;
      if (slug(block.fields.pattern ?? '') !== pattern) continue;
      if (['pending', 'proposed', 'approved', 'applied', 'verified'].includes(block.fields.state ?? '')) return block;
    }
    return undefined;
  }

  /** Create the pending promotion governing an entry, unless one already does. */
  function createPromotion(entry: ParsedBlock, reason: string): ParsedBlock | undefined {
    refresh();
    const key = patternKey(entry);
    if (livePromotion(key) !== undefined) return undefined;
    const day = dayStamp();
    const id = nextId('PMO', day, byId.keys());
    const block: RenderableBlock = {
      id,
      type: 'promotion',
      fields: {
        logged: nowIso(),
        type: 'promotion',
        status: 'pending',
        priority: entry.fields.priority ?? 'medium',
        area: entry.fields.area ?? 'general',
        scope: entry.fields.scope ?? 'global',
        pattern: entry.fields.pattern,
        count: entry.fields.count,
        tasks: entry.fields.tasks,
        first: entry.fields.first,
        last: entry.fields.last,
        'see-also': entry.id,
        source: 'threshold',
        state: 'pending',
        target: '',
        decided: '',
        review: '',
        verdict: '',
      },
      sections: {
        summary: '',
        details: reason,
        action: '',
        resolution: '',
      },
    };
    appendRaw(block);
    // The returned object is the pre-render block; `raw`/`extra` are filled
    // by the re-read inside `appendRaw`, which the index now holds.
    return block as ParsedBlock;
  }

  /** Append a rendered block to its file, returning the indexed copy. */
  function appendRaw(block: RenderableBlock): ParsedBlock {
    const kind = kindOf(block.id);
    const cached = state.get(kind) ?? { text: '' };
    const cut = cached.text.indexOf(TRAILER);
    const head = (cut >= 0 ? cached.text.slice(0, cut) : cached.text).replace(/\s*$/, '\n\n');
    const tail = cut >= 0 ? cached.text.slice(cut) : TRAILER + '\n';
    // `renderEntry` reads only id/type/fields/sections/extra; a freshly built
    // block may omit `raw` and carry empty fields the renderer skips.
    write(kind, `${head}${renderEntry(block as ParsedBlock)}\n\n${tail}`);
    // `write` re-reads the file, so the index holds the canonical ParsedBlock;
    // the fallback is the block just rendered (minus `raw`/`extra` defaults).
    return byId.get(block.id) ?? (block as ParsedBlock);
  }

  /**
   * Log one learning. Same pattern and scope updates the existing entry.
   */
  function logRaw(input: LogInput): LogResult {
    refresh();
    const kindName = input.kind === 'error' ? 'error' : 'learning';
    const type = kindName === 'error' ? 'tool-error' : String(input.type ?? '');
    const memory = MEMORY_ROLES.includes(String(input.memory)) ? String(input.memory) : 'lesson';
    if (kindName === 'learning' && !TYPES.includes(type)) {
      throw new StoreError('invalid', `type must be one of ${TYPES.join(', ')}`);
    }
    const pattern = slug(input.pattern ?? '');
    const scope = String(input.scope ?? 'global').trim() || 'global';
    const today = dateStamp();
    const existing = pattern.length > 0 ? byPattern.get(`${pattern}\u0000${scope}`) : undefined;

    if (existing !== undefined && existing.type !== 'promotion') {
      const patch: MergePatch & { fields: Record<string, unknown>; sections: Record<string, string> } = {
        fields: {
          count: String(int(existing.fields.count) + 1),
          tasks: existing.fields.last === today ? String(int(existing.fields.tasks)) : String(int(existing.fields.tasks) + 1),
          last: today,
          source: input.source ?? existing.fields.source,
        },
        sections: {},
      };
      if (input.details !== undefined && String(input.details).trim().length > 0) {
        const line = `- ${today}: ${String(input.details).replace(/\s*\n\s*/g, ' ').trim()}`;
        const current = existing.sections.details ?? '';
        const next = `${current}${current.length > 0 ? '\n' : ''}${line}`;
        if (next.length <= limits.maxEntryChars) patch.sections.details = next;
      }
      if (input.quote !== undefined && String(input.quote).trim().length > 0 && String(existing.fields.quote ?? '').length === 0) {
        patch.fields.quote = String(input.quote).trim();
      }
      if (input.session !== undefined && String(input.session).trim().length > 0 && String(existing.fields.session ?? '').length === 0) {
        patch.fields.session = String(input.session).trim();
      }
      const merged = merge(existing, patch);
      assertSize(merged);
      const updated: LogResult = { entry: writeBlock(merged), created: false, promotion: undefined };
      updated.promotion = maybePromote(updated.entry);
      return updated;
    }

    const prefix = KINDS[kindName].prefix;
    const id = nextId(prefix, dayStamp(), byId.keys());
    const fields: Record<string, string> = {
      logged: nowIso(),
      type,
      memory: memory === 'lesson' ? '' : memory,
      status: 'pending',
      priority: PRIORITIES.includes(String(input.priority)) ? String(input.priority) : 'medium',
      area: slug(input.area ?? 'general', 32) || 'general',
      scope,
      pattern,
      count: '1',
      tasks: '1',
      first: today,
      last: today,
      'see-also': String(input.seeAlso ?? '').trim(),
      source: String(input.source ?? 'self_observation'),
      quote: String(input.quote ?? '').trim(),
      session: String(input.session ?? '').trim(),
      related: String(input.related ?? '').trim(),
      tags: String(input.tags ?? '').trim(),
    };
    for (const key of Object.keys(fields)) if ((fields[key] ?? '').length === 0) delete fields[key];
    const block: RenderableBlock = {
      id,
      type,
      fields,
      sections: {
        summary: String(input.summary ?? '').trim(),
        details: String(input.details ?? '').trim(),
        action: String(input.action ?? '').trim(),
      },
      extra: [],
      raw: '',
    };
    if ((block.sections.summary ?? '').length === 0) {
      throw new StoreError('invalid', 'summary is required: one line saying what was learned');
    }
    const clean = merge({ fields: {}, sections: {}, extra: [] }, { fields: block.fields, sections: block.sections });
    assertSize(clean);
    const entry = appendRaw({ ...block, fields: clean.fields, sections: clean.sections });
    const result: LogResult = { entry, created: true, promotion: undefined };
    result.promotion = maybePromote(entry);
    return result;
  }

  /** Run one store mutation under the per-store lock. */
  function runLocked<T>(fn: () => T): T {
    try {
      return withLock(path.join(dir, '.lock'), fn);
    } catch (error) {
      if (error instanceof LockError) throw new StoreError('busy', error.message);
      throw error;
    }
  }

  /** Record one entry under the store lock. */
  function log(input: LogInput): LogResult {
    return runLocked(() => logRaw(input));
  }

  /** Replace one block in its file. */
  function writeBlock(block: ParsedBlock): ParsedBlock {
    const kind = kindOf(block.id);
    const cached = state.get(kind);
    if (cached === undefined) throw new StoreError('missing', `entry ${block.id} is no longer in ${KINDS[kind].file}`);
    const text = replaceBlock(cached.text, block.id, renderEntry(block));
    if (text === null) throw new StoreError('missing', `entry ${block.id} is no longer in ${KINDS[kind].file}`);
    write(kind, text);
    // `write` re-reads the file, so the index holds the canonical ParsedBlock.
    return byId.get(block.id) ?? block;
  }

  /** Promote the store entry to a pending promotion when the threshold is met. */
  function maybePromote(entry: ParsedBlock): ParsedBlock | undefined {
    if (entry.type === 'promotion') return undefined;
    const pattern = slug(entry.fields.pattern ?? '');
    if (pattern.length === 0) return undefined;
    const count = int(entry.fields.count);
    const tasks = int(entry.fields.tasks);
    if (count < threshold.minCount || tasks < threshold.minTasks) return undefined;
    if (daysBetween(entry.fields.first ?? '', entry.fields.last ?? '') > threshold.windowDays) return undefined;
    const reason = `Seen ${count} times across ${tasks} days between ${entry.fields.first} and ${entry.fields.last}. Threshold: ${threshold.minCount} sightings, ${threshold.minTasks} days, ${threshold.windowDays} day window.`;
    return createPromotion(entry, reason);
  }

  /**
   * Update an entry's fields or prose.
   *
   * `status` and `priority` are validated; `details`, `action` and `summary`
   * replace their section outright, because a panel edit is an authored edit.
   */
  /** Update one entry or promotion (the unlocked body of `update`). */
  function updateRaw(id: string, patch: EntryPatch): ParsedBlock {
    refresh();
    const block = byId.get(id);
    if (block === undefined) throw new StoreError('missing', `no entry ${id}`);
    const next: { fields: Record<string, string>; sections: Record<string, string> } = { fields: {}, sections: {} };
    if (patch.status !== undefined) {
      if (!STATUSES.includes(String(patch.status))) {
        throw new StoreError('invalid', `status must be one of ${STATUSES.join(', ')}`);
      }
      next.fields.status = String(patch.status);
    }
    if (patch.priority !== undefined) {
      if (!PRIORITIES.includes(String(patch.priority))) {
        throw new StoreError('invalid', `priority must be one of ${PRIORITIES.join(', ')}`);
      }
      next.fields.priority = String(patch.priority);
    }
    if (patch.area !== undefined) next.fields.area = slug(patch.area, 32) || 'general';
    if (patch.memory !== undefined) {
      const memory = String(patch.memory);
      if (!MEMORY_ROLES.includes(memory)) throw new StoreError('invalid', `memory must be one of ${MEMORY_ROLES.join(', ')}`);
      next.fields.memory = memory === 'lesson' ? '' : memory;
    }
    if (patch.paths !== undefined) next.fields.paths = String(patch.paths);
    if (patch.check !== undefined) next.fields.check = String(patch.check);
    if (patch.quote !== undefined) next.fields.quote = String(patch.quote);
    if (patch.session !== undefined) next.fields.session = String(patch.session);
    if (patch.tags !== undefined) next.fields.tags = String(patch.tags);
    if (patch.related !== undefined) next.fields.related = String(patch.related);
    for (const key of ['summary', 'details', 'action', 'resolution'] as const) {
      if (patch[key] !== undefined) next.sections[key] = String(patch[key]);
    }
    // The judge's reason goes in its own section; `judge` as a field names the
    // models that decided, so the two are not the same key.
    if (patch.judgeReason !== undefined) next.sections.judge = String(patch.judgeReason);
    if (patch.state !== undefined) {
      if (!PROMOTION_STATES.includes(String(patch.state))) {
        throw new StoreError('invalid', `state must be one of ${PROMOTION_STATES.join(', ')}`);
      }
      next.fields.state = String(patch.state);
    }
    if (patch.target !== undefined) next.fields.target = String(patch.target);
    if (patch.path !== undefined) next.fields.path = String(patch.path);
    if (patch.decided !== undefined) next.fields.decided = String(patch.decided);
    if (patch.review !== undefined) next.fields.review = String(patch.review);
    if (patch.verdict !== undefined) next.fields.verdict = String(patch.verdict);
    if (patch.judged !== undefined) next.fields.judged = String(patch.judged);
    if (patch.judgement !== undefined) next.fields.judgement = String(patch.judgement);
    if (patch.confidence !== undefined) {
      const value = Number(patch.confidence);
      if (!Number.isFinite(value) || value < 0 || value > 1) {
        throw new StoreError('invalid', 'confidence must be a number between 0 and 1');
      }
      next.fields.confidence = value.toFixed(2);
    }
    if (patch.judge !== undefined) next.fields.judge = String(patch.judge);
    if (patch.decidedBy !== undefined) next.fields['decided-by'] = String(patch.decidedBy);
    const merged = merge(block, next);
    assertSize(merged);
    return writeBlock(merged);
  }

  /** Change one entry or promotion under the store lock. */
  function update(id: string, patch: EntryPatch): ParsedBlock {
    return runLocked(() => updateRaw(id, patch));
  }

  /** Remove one entry (the unlocked body of `remove`). */
  function removeRaw(id: string): { id: string; file: string } {
    refresh();
    const block = byId.get(id);
    if (block === undefined) throw new StoreError('missing', `no entry ${id}`);
    const kind = kindOf(id);
    const cached = state.get(kind);
    if (cached === undefined) throw new StoreError('missing', `entry ${id} is no longer in ${KINDS[kind].file}`);
    const text = removeBlock(cached.text, id);
    if (text === null) throw new StoreError('missing', `entry ${id} is no longer in ${KINDS[kind].file}`);
    write(kind, text);
    return { id, file: KINDS[kind].file };
  }

  /** Apply several updates under one lock, restoring every block if one fails. */
  function updateManyRaw(patches: { id: string; patch: EntryPatch }[]): ParsedBlock[] {
    refresh();
    const list: { id: string; patch: EntryPatch }[] = Array.isArray(patches) ? patches : [];
    const originals: ParsedBlock[] = [];
    try {
      for (const item of list) {
        const block = byId.get(String(item?.id ?? ''));
        if (block === undefined) throw new StoreError('missing', `no entry ${item?.id}`);
        originals.push(block);
        updateRaw(block.id, item.patch ?? {});
      }
      return list.map((item) => {
        const updated = byId.get(String(item.id));
        if (updated === undefined) throw new StoreError('missing', `no entry ${item.id}`);
        return toRow(updated);
        // `StoreLike.updateMany` declares ParsedBlock[], but this method has
        // always returned entry rows; the cast preserves that on-disk/API shape.
      }) as unknown as ParsedBlock[];
    } catch (error) {
      for (const block of originals) {
        try {
          writeBlock(block);
        } catch {
          // The original write is the best recovery available; the caller sees the first error.
        }
      }
      throw error;
    }
  }

  /** Apply several updates under one lock, restoring every block if one fails. */
  function updateMany(patches: { id: string; patch: EntryPatch }[]): ParsedBlock[] {
    return runLocked(() => updateManyRaw(patches));
  }

  /** Remove one entry under the store lock. */
  function remove(id: string): { id: string; file: string } {
    return runLocked(() => removeRaw(id));
  }

  /**
   * Query entries, newest first.
   */
  function search(query: SearchQuery = {}): { total: number; entries: EntryRow[] } {
    refresh();
    const limit = Math.max(1, Math.min(200, Number.parseInt(String(query.limit ?? 20), 10) || 20));
    const offset = Math.max(0, Number.parseInt(String(query.offset ?? 0), 10) || 0);
    const needle = String(query.query ?? '').trim().toLowerCase();
    const due = query.dueReview === true;
    const today = dateStamp();
    const rows: EntryRow[] = [];
    for (const block of byId.values()) {
      if (query.kind === 'entry' && block.type === 'promotion') continue;
      if (query.kind === 'promotion' && block.type !== 'promotion') continue;
      if (query.type !== undefined && block.fields.type !== query.type && block.type !== query.type) continue;
      if (query.memory !== undefined && (block.fields.memory ?? 'lesson') !== query.memory) continue;
      // A promotion's lifecycle lives in `state`; its `status` field is not the
      // entry status, so a status filter must not sweep promotions in. This is
      // the same rule `stats()` follows.
      if (query.status !== undefined) {
        if (block.type === 'promotion') continue;
        if (block.fields.status !== query.status) continue;
      }
      if (query.pattern !== undefined && slug(block.fields.pattern ?? '') !== slug(query.pattern)) continue;
      if (query.area !== undefined && (block.fields.area ?? 'general') !== slug(query.area, 32)) continue;
      if (query.state !== undefined && block.fields.state !== query.state) continue;
      if (query.judgement !== undefined && block.fields.judgement !== query.judgement) continue;
      if (query.verdict !== undefined && block.fields.verdict !== query.verdict) continue;
      if (due) {
        if (block.type !== 'promotion') continue;
        if (!['applied', 'verified'].includes(String(block.fields.state ?? ''))) continue;
        if (String(block.fields.review ?? '') === '' || String(block.fields.review) > today) continue;
      }
      if (needle.length > 0 && !matches(block, needle)) continue;
      rows.push(toRow(block));
    }
    rows.sort((a, b) => String(b.logged).localeCompare(String(a.logged)) || b.id.localeCompare(a.id));
    return { total: rows.length, entries: rows.slice(offset, offset + limit) };
  }

  /** Whether a block's searchable text contains the needle. */
  function matches(block: ParsedBlock, needle: string): boolean {
    const haystack = [
      block.id,
      block.type,
      block.fields.memory ?? 'lesson',
      block.fields.quote ?? '',
      block.fields.session ?? '',
      block.fields.supersedes ?? '',
      block.fields.paths ?? '',
      block.fields.pattern ?? '',
      block.fields.area ?? '',
      block.fields.tags ?? '',
      block.fields.related ?? '',
      block.sections.summary ?? '',
      block.sections.details ?? '',
      block.sections.action ?? '',
      block.sections.resolution ?? '',
    ]
      .join('\n')
      .toLowerCase();
    return haystack.includes(needle);
  }

  /** The shape the panel and the search tool return for one entry. */
  function toRow(block: ParsedBlock): EntryRow {
    const kind = kindPrefixOf(block.id);
    return {
      id: block.id,
      type: block.type,
      memory: block.fields.memory ?? 'lesson',
      file: kind === undefined ? '' : KINDS[kind].file,
      logged: block.fields.logged ?? '',
      status: block.fields.status ?? '',
      priority: block.fields.priority ?? '',
      area: block.fields.area ?? '',
      scope: block.fields.scope ?? '',
      pattern: block.fields.pattern ?? '',
      count: int(block.fields.count),
      tasks: int(block.fields.tasks),
      first: block.fields.first ?? '',
      last: block.fields.last ?? '',
      source: block.fields.source ?? '',
      quote: block.fields.quote ?? '',
      session: block.fields.session ?? '',
      seeAlso: block.fields['see-also'] ?? '',
      supersedes: block.fields.supersedes ?? '',
      related: block.fields.related ?? '',
      tags: block.fields.tags ?? '',
      state: block.fields.state ?? '',
      target: block.fields.target ?? '',
      path: block.fields.path ?? '',
      paths: block.fields.paths ?? '',
      check: block.fields.check ?? '',
      review: block.fields.review ?? '',
      verdict: block.fields.verdict ?? '',
      judged: block.fields.judged ?? '',
      judgement: block.fields.judgement ?? '',
      confidence: block.fields.confidence ?? '',
      judge: block.fields.judge ?? '',
      decidedBy: block.fields['decided-by'] ?? '',
      summary: block.sections.summary ?? '',
      details: block.sections.details ?? '',
      action: block.sections.action ?? '',
      resolution: block.sections.resolution ?? '',
      judgeReason: block.sections.judge ?? '',
    };
  }

  /** One entry row plus its raw block text, if it exists. */
  function get(id: string): StoreEntry | undefined {
    refresh();
    const block = byId.get(String(id));
    if (block === undefined) return undefined;
    return { ...toRow(block), raw: block.raw };
  }

  /** Counters for the panel and for a cheap status answer. */
  function stats(): StoreStats {
    refresh();
    const byType: Record<string, number> = {};
    const byStatus: Record<string, number> = {};
    const byArea: Record<string, number> = {};
    const byMemory: StoreStats['byMemory'] = { lesson: 0, directive: 0, failure: 0, profile: 0 };
    const patterns = new Map<string, StoreStats['patterns'][number]>();
    let promotions = 0;
    let entriesTotal = 0;
    let due = 0;
    const byState: Record<string, number> = {};
    const byVerdict: StoreStats['promotions']['byVerdict'] = { helped: 0, neutral: 0, hurt: 0 };
    const today = dateStamp();
    for (const block of byId.values()) {
      const type = block.fields.type ?? block.type;
      byType[type] = (byType[type] ?? 0) + 1;
      if (block.type === 'promotion') {
        promotions += 1;
        const stateValue = String(block.fields.state ?? 'pending');
        byState[stateValue] = (byState[stateValue] ?? 0) + 1;
        const verdict = String(block.fields.verdict ?? '');
        if (Object.hasOwn(byVerdict, verdict)) byVerdict[verdict as keyof typeof byVerdict] += 1;
        if (['applied', 'verified'].includes(String(block.fields.state ?? '')) && String(block.fields.review ?? '') !== '' && String(block.fields.review) <= today) {
          due += 1;
        }
        continue;
      }
      entriesTotal += 1;
      const status = block.fields.status ?? 'pending';
      byStatus[status] = (byStatus[status] ?? 0) + 1;
      const area = block.fields.area ?? 'general';
      byArea[area] = (byArea[area] ?? 0) + 1;
      const memory = String(block.fields.memory ?? 'lesson');
      if (Object.hasOwn(byMemory, memory)) byMemory[memory as keyof typeof byMemory] += 1;
      const pattern = slug(block.fields.pattern ?? '');
      if (pattern.length === 0) continue;
      const row = patterns.get(pattern) ?? { pattern, count: 0, tasks: 0, entries: [] };
      row.count += int(block.fields.count);
      row.tasks = Math.max(row.tasks, int(block.fields.tasks));
      row.entries.push(block.id);
      patterns.set(pattern, row);
    }
    const files = Object.entries(KINDS).map(([kind, spec]) => {
      const cached = state.get(kind as StoreKind);
      return { name: spec.file, entries: cached?.blocks.length ?? 0, bytes: cached?.sizeBytes ?? 0 };
    });
    return {
      dir,
      total: byId.size,
      entriesTotal,
      byType,
      byStatus,
      byArea,
      byMemory,
      files,
      patterns: [...patterns.values()].sort((a, b) => b.count - a.count).slice(0, 20),
      promotions: { total: promotions, due, byVerdict, byState },
      threshold,
      limits,
      lastWrite,
    };
  }

  /** Merge a cluster of entries into a canonical one, under the store lock. */
  function mergeEntriesRaw(canonicalId: string, ids: string[]): MergeResult {
    refresh();
    const canonical = byId.get(String(canonicalId ?? ''));
    if (canonical === undefined || canonical.type === 'promotion') {
      throw new StoreError('missing', `no entry ${canonicalId}`);
    }
    const others: ParsedBlock[] = [];
    const seen = new Set([canonical.id]);
    for (const id of Array.isArray(ids) ? ids : []) {
      const key = String(id ?? '');
      if (key.length === 0 || seen.has(key)) continue;
      const block = byId.get(key);
      if (block === undefined || block.type === 'promotion') throw new StoreError('missing', `no entry ${key}`);
      seen.add(key);
      others.push(block);
    }
    if (others.length === 0) throw new StoreError('invalid', 'pass at least one other entry id to merge');
    const all = [canonical, ...others];
    for (const block of all) {
      const status = block.fields.status ?? 'pending';
      if (!['pending', 'approved'].includes(status)) {
        throw new StoreError('invalid', `${block.id} is ${status}; only pending or approved entries can be merged`);
      }
      const live = promotionFor(block.fields.pattern ?? '');
      if (live !== undefined) {
        throw new StoreError('invalid', `${block.id} has a live promotion; review or retire the rule first`);
      }
    }

    let count = 0;
    let tasks = 0;
    let first = '';
    let last = '';
    const tags = new Set<string>();
    const related = new Set<string>();
    const supersedes = new Set<string>();
    let quote = '';
    let session = '';
    for (const block of all) {
      count += int(block.fields.count);
      tasks = Math.max(tasks, int(block.fields.tasks));
      const valueFirst = String(block.fields.first ?? '');
      if (valueFirst.length > 0 && (first.length === 0 || valueFirst < first)) first = valueFirst;
      const valueLast = String(block.fields.last ?? '');
      if (valueLast.length > 0 && (last.length === 0 || valueLast > last)) last = valueLast;
      for (const tag of String(block.fields.tags ?? '').split(',')) {
        const clean = tag.trim();
        if (clean.length > 0) tags.add(clean);
      }
      for (const file of String(block.fields.related ?? '').split(',')) {
        const clean = file.trim();
        if (clean.length > 0) related.add(clean);
      }
      for (const id of String(block.fields.supersedes ?? '').split(',')) {
        const clean = id.trim();
        if (clean.length > 0) supersedes.add(clean);
      }
      if (quote.length === 0 && String(block.fields.quote ?? '').length > 0) quote = String(block.fields.quote);
      if (session.length === 0 && String(block.fields.session ?? '').length > 0) session = String(block.fields.session);
    }
    for (const block of others) supersedes.add(block.id);

    const canonicalNext = merge(canonical, {
      fields: {
        count: String(count),
        tasks: String(tasks),
        first,
        last,
        tags: [...tags].join(', '),
        related: [...related].join(', '),
        supersedes: [...supersedes].join(', '),
        quote,
        session,
      },
    });
    assertSize(canonicalNext);
    writeBlock(canonicalNext);
    const stamped = dateStamp();
    for (const block of others) {
      const resolved = merge(block, {
        fields: { status: 'resolved' },
        sections: { resolution: `Merged into ${canonical.id} on ${stamped}.` },
      });
      assertSize(resolved);
      writeBlock(resolved);
    }
    return {
      canonical: canonical.id,
      ids: others.map((block) => block.id),
      count,
      tasks,
      first,
      last,
      tags: [...tags],
      related: [...related],
      supersedes: [...supersedes],
    };
  }

  /** Merge a cluster of entries into a canonical one, under the store lock. */
  function mergeEntries(canonicalId: string, ids: string[]): MergeResult {
    return runLocked(() => mergeEntriesRaw(canonicalId, ids));
  }

  /** The promotion still governing a pattern, if any. */
  function promotionFor(pattern: string): ParsedBlock | undefined {
    refresh();
    const wanted = slug(pattern);
    if (wanted.length === 0) return undefined;
    for (const block of byId.values()) {
      if (block.type !== 'promotion') continue;
      if (slug(block.fields.pattern ?? '') !== wanted) continue;
      if (['pending', 'proposed', 'approved', 'applied', 'verified'].includes(block.fields.state ?? '')) return block;
    }
    return undefined;
  }

  /**
   * Record a proposal on the promotion that governs this entry.
   *
   * Called when someone asks to promote before the threshold was reached, so the
   * request has a record even without three sightings.
   */
  function proposePromotionRaw(id: string, proposal: ProposalInput): ParsedBlock {
    refresh();
    const entry = byId.get(id);
    if (entry === undefined) throw new StoreError('missing', `no entry ${id}`);
    let record = promotionFor(entry.fields.pattern ?? '');
    if (record === undefined) {
      record = maybePromote(entry) ?? createPromotion(entry, `Requested manually for ${id}.`);
    }
    if (record === undefined) throw new StoreError('missing', `no promotion can be created for ${id}`);
    const patch: { fields: Record<string, string>; sections: Record<string, string> } = {
      fields: { state: 'proposed', target: proposal.target, paths: String(proposal.paths ?? ''), check: String(proposal.check ?? '') },
      sections: { summary: proposal.rule, action: proposal.snippet },
    };
    if (proposal.details !== undefined) patch.sections.details = proposal.details;
    const merged = merge(record, patch);
    assertSize(merged);
    return writeBlock(merged);
  }

  /** Record one manual proposal under the store lock. */
  function proposePromotion(id: string, proposal: ProposalInput): ParsedBlock {
    return runLocked(() => proposePromotionRaw(id, proposal));
  }

  /** Promotions a person approved that no session has applied yet. */
  function approved(): EntryRow[] {
    refresh();
    const rows: EntryRow[] = [];
    for (const block of byId.values()) {
      if (block.type !== 'promotion') continue;
      if (block.fields.state === 'approved') rows.push(toRow(block));
    }
    return rows;
  }

  const store: StoreLike = {
    dir,
    paths,
    ensure,
    refresh,
    log,
    update,
    updateMany,
    remove,
    get,
    search,
    stats,
    approved,
    promotionFor,
    proposePromotion,
    mergeEntries,
    createPromotion: (id: string) => {
      refresh();
      const block = byId.get(id);
      if (block === undefined) throw new StoreError('missing', `no entry ${id}`);
      return maybePromote(block) ?? createPromotion(block, `Requested manually for ${id}.`);
    },
    /** Exposed for tests and for the panel's raw view. */
    raw: (kind: string) => state.get(kind as StoreKind)?.text ?? '',
  };
  return store;
}
