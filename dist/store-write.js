import fs from 'node:fs';
import path from 'node:path';
import { TRAILER, renderEntry, replaceBlock } from './parse.js';
import { LockError, withLock } from './lock.js';
import { dateStamp, dayStamp, daysBetween, nextId, nowIso } from './ids.js';
import { KINDS, MEMORY_ROLES, PRIORITIES, PROMOTION_STATES, STATUSES, StoreError, TYPES, int, kindOf, patternKey, sizeOf, slug } from './store-constants.js';
/** Build the write side of the store over the shared state and the reader. */
export function createStoreWriter(storeState, reader) {
    const state = storeState.state;
    const byId = storeState.byId;
    const byPattern = storeState.byPattern;
    const dir = storeState.dir;
    const limits = storeState.limits;
    const threshold = storeState.threshold;
    const redact = storeState.redact;
    const paths = storeState.paths;
    /** Serialize every write. Two tool calls in one step must not interleave. */
    function lock(fn) {
        const run = storeState.queue.then(fn, fn);
        storeState.queue = run.then(() => undefined, () => undefined);
        return run;
    }
    /** Copy a file into `backups/` before it is rewritten, keeping the last 20. */
    function backup(kind) {
        const file = path.join(dir, KINDS[kind].file);
        if (!fs.existsSync(file))
            return;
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
            }
            catch {
                /* a backup that cannot be pruned is not worth failing the write */
            }
        }
    }
    /** Write through a temp file in the same directory, then rename. */
    function write(kind, text) {
        const file = path.join(dir, KINDS[kind].file);
        const bytes = Buffer.byteLength(text, 'utf8');
        if (bytes > limits.maxFileBytes) {
            throw new StoreError('limit', `${KINDS[kind].file} would grow to ${bytes} bytes, above the ${limits.maxFileBytes} byte limit. Resolve or delete entries, or raise limits.maxFileBytes.`);
        }
        backup(kind);
        const tmp = `${file}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        fs.writeFileSync(tmp, text);
        fs.renameSync(tmp, file);
        state.delete(kind);
        reader.read(kind);
        storeState.lastWrite = nowIso();
    }
    /** Merge a field patch into a block and render it. */
    function merge(block, patch) {
        const fields = { ...block.fields };
        const sections = { ...block.sections };
        for (const [key, value] of Object.entries(patch.fields ?? {})) {
            if (value === undefined)
                continue;
            fields[key] = redact(String(value)).trim();
        }
        for (const [key, value] of Object.entries(patch.sections ?? {})) {
            if (value === undefined)
                continue;
            sections[key] = redact(String(value)).trim();
        }
        for (const key of Object.keys(fields)) {
            if (String(fields[key]).length === 0)
                delete fields[key];
        }
        // The spread keeps the caller's block shape (full ParsedBlock in the
        // update paths, a field/sections-only literal in `logRaw`).
        return { ...block, fields, sections };
    }
    /** Fail when an entry would exceed the configured character limit. */
    function assertSize(entry) {
        const size = sizeOf(entry);
        if (size > limits.maxEntryChars) {
            throw new StoreError('limit', `entry is ${size} characters, above the ${limits.maxEntryChars} character limit. Shorten Details or Action.`);
        }
    }
    /** Create the pending promotion governing an entry, unless one already does. */
    function createPromotion(entry, reason) {
        reader.refresh();
        const key = patternKey(entry);
        if (reader.livePromotion(key) !== undefined)
            return undefined;
        const day = dayStamp();
        const id = nextId('PMO', day, byId.keys());
        const block = {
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
        return block;
    }
    /** Append a rendered block to its file, returning the indexed copy. */
    function appendRaw(block) {
        const kind = kindOf(block.id);
        const cached = state.get(kind) ?? { text: '' };
        const cut = cached.text.indexOf(TRAILER);
        const head = (cut >= 0 ? cached.text.slice(0, cut) : cached.text).replace(/\s*$/, '\n\n');
        const tail = cut >= 0 ? cached.text.slice(cut) : TRAILER + '\n';
        // `renderEntry` reads only id/type/fields/sections/extra; a freshly built
        // block may omit `raw` and carry empty fields the renderer skips.
        write(kind, `${head}${renderEntry(block)}\n\n${tail}`);
        // `write` re-reads the file, so the index holds the canonical ParsedBlock;
        // the fallback is the block just rendered (minus `raw`/`extra` defaults).
        return byId.get(block.id) ?? block;
    }
    /**
     * Log one learning. Same pattern and scope updates the existing entry.
     */
    function logRaw(input) {
        reader.refresh();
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
            const patch = {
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
                if (next.length <= limits.maxEntryChars)
                    patch.sections.details = next;
            }
            if (input.quote !== undefined && String(input.quote).trim().length > 0 && String(existing.fields.quote ?? '').length === 0) {
                patch.fields.quote = String(input.quote).trim();
            }
            if (input.session !== undefined && String(input.session).trim().length > 0 && String(existing.fields.session ?? '').length === 0) {
                patch.fields.session = String(input.session).trim();
            }
            const merged = merge(existing, patch);
            assertSize(merged);
            const updated = { entry: writeBlock(merged), created: false, promotion: undefined };
            updated.promotion = maybePromote(updated.entry);
            return updated;
        }
        const prefix = KINDS[kindName].prefix;
        const id = nextId(prefix, dayStamp(), byId.keys());
        const fields = {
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
        for (const key of Object.keys(fields))
            if ((fields[key] ?? '').length === 0)
                delete fields[key];
        const block = {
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
        const result = { entry, created: true, promotion: undefined };
        result.promotion = maybePromote(entry);
        return result;
    }
    /** Run one store mutation under the per-store lock. */
    function runLocked(fn) {
        try {
            return withLock(path.join(dir, '.lock'), fn);
        }
        catch (error) {
            if (error instanceof LockError)
                throw new StoreError('busy', error.message);
            throw error;
        }
    }
    /** Record one entry under the store lock. */
    function log(input) {
        return runLocked(() => logRaw(input));
    }
    /** Replace one block in its file. */
    function writeBlock(block) {
        const kind = kindOf(block.id);
        const cached = state.get(kind);
        if (cached === undefined)
            throw new StoreError('missing', `entry ${block.id} is no longer in ${KINDS[kind].file}`);
        const text = replaceBlock(cached.text, block.id, renderEntry(block));
        if (text === null)
            throw new StoreError('missing', `entry ${block.id} is no longer in ${KINDS[kind].file}`);
        write(kind, text);
        // `write` re-reads the file, so the index holds the canonical ParsedBlock.
        return byId.get(block.id) ?? block;
    }
    /** Promote the store entry to a pending promotion when the threshold is met. */
    function maybePromote(entry) {
        if (entry.type === 'promotion')
            return undefined;
        const pattern = slug(entry.fields.pattern ?? '');
        if (pattern.length === 0)
            return undefined;
        const count = int(entry.fields.count);
        const tasks = int(entry.fields.tasks);
        if (count < threshold.minCount || tasks < threshold.minTasks)
            return undefined;
        if (daysBetween(entry.fields.first ?? '', entry.fields.last ?? '') > threshold.windowDays)
            return undefined;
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
    function updateRaw(id, patch) {
        reader.refresh();
        const block = byId.get(id);
        if (block === undefined)
            throw new StoreError('missing', `no entry ${id}`);
        const next = { fields: {}, sections: {} };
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
        if (patch.area !== undefined)
            next.fields.area = slug(patch.area, 32) || 'general';
        if (patch.memory !== undefined) {
            const memory = String(patch.memory);
            if (!MEMORY_ROLES.includes(memory))
                throw new StoreError('invalid', `memory must be one of ${MEMORY_ROLES.join(', ')}`);
            next.fields.memory = memory === 'lesson' ? '' : memory;
        }
        if (patch.paths !== undefined)
            next.fields.paths = String(patch.paths);
        if (patch.check !== undefined)
            next.fields.check = String(patch.check);
        if (patch.quote !== undefined)
            next.fields.quote = String(patch.quote);
        if (patch.session !== undefined)
            next.fields.session = String(patch.session);
        if (patch.tags !== undefined)
            next.fields.tags = String(patch.tags);
        if (patch.related !== undefined)
            next.fields.related = String(patch.related);
        for (const key of ['summary', 'details', 'action', 'resolution']) {
            if (patch[key] !== undefined)
                next.sections[key] = String(patch[key]);
        }
        // The judge's reason goes in its own section; `judge` as a field names the
        // models that decided, so the two are not the same key.
        if (patch.judgeReason !== undefined)
            next.sections.judge = String(patch.judgeReason);
        if (patch.state !== undefined) {
            if (!PROMOTION_STATES.includes(String(patch.state))) {
                throw new StoreError('invalid', `state must be one of ${PROMOTION_STATES.join(', ')}`);
            }
            next.fields.state = String(patch.state);
        }
        if (patch.target !== undefined)
            next.fields.target = String(patch.target);
        if (patch.path !== undefined)
            next.fields.path = String(patch.path);
        if (patch.decided !== undefined)
            next.fields.decided = String(patch.decided);
        if (patch.review !== undefined)
            next.fields.review = String(patch.review);
        if (patch.verdict !== undefined)
            next.fields.verdict = String(patch.verdict);
        if (patch.judged !== undefined)
            next.fields.judged = String(patch.judged);
        if (patch.judgement !== undefined)
            next.fields.judgement = String(patch.judgement);
        if (patch.confidence !== undefined) {
            const value = Number(patch.confidence);
            if (!Number.isFinite(value) || value < 0 || value > 1) {
                throw new StoreError('invalid', 'confidence must be a number between 0 and 1');
            }
            next.fields.confidence = value.toFixed(2);
        }
        if (patch.judge !== undefined)
            next.fields.judge = String(patch.judge);
        if (patch.decidedBy !== undefined)
            next.fields['decided-by'] = String(patch.decidedBy);
        const merged = merge(block, next);
        assertSize(merged);
        return writeBlock(merged);
    }
    /** Change one entry or promotion under the store lock. */
    function update(id, patch) {
        return runLocked(() => updateRaw(id, patch));
    }
    return {
        log,
        update,
        createPromotion: (id) => {
            reader.refresh();
            const block = byId.get(id);
            if (block === undefined)
                throw new StoreError('missing', `no entry ${id}`);
            return maybePromote(block) ?? createPromotion(block, `Requested manually for ${id}.`);
        },
        merge,
        assertSize,
        write,
        writeBlock,
        maybePromote,
        createPromotionForEntry: createPromotion,
        updateRaw,
        runLocked,
    };
}
