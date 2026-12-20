/**
 * Shared fixtures for the sweep tests: temporary stores with one promotion
 * past the threshold, or one plain entry for the closing rules.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openStore } from '../dist/store.js';
import { sweep } from '../dist/sweep.js';
import type { StoreLike } from '../dist/types.js';
import type { SweepConfigLike } from '../dist/sweep.js';

interface StoreWithPromotionOptions {
  promotion?: SweepConfigLike['promotion'];
  autoResolve?: SweepConfigLike['autoResolve'];
}
interface StoreWithEntryOptions {
  promotion?: SweepConfigLike['promotion'];
  autoResolve?: SweepConfigLike['autoResolve'];
}

/** Create a fresh temporary directory for one sweep fixture. */
function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sweep-'));
}

export const lesson = {
  type: 'correction',
  summary: 'I claimed the tests passed without reading the exit code.',
  details: 'The command printed FAIL and exited 1.',
  action: 'Read the exit code before claiming anything passed.',
  pattern: 'verify-exit-code',
};

/** Replace the prose of one section in a store file, then reopen it. */
export function rewriteSection(store: StoreLike, file: string, heading: string, body: string) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const pattern = new RegExp(`(### ${heading}\\n)[\\s\\S]*?(?=\\n### |\\n<!-- end)`);
  fs.writeFileSync(target, text.replace(pattern, `$1${body}\n`), 'utf8');
  store.refresh();
}

/** Replace every occurrence of a `- Field: value` line in a store file. */
export function rewriteField(store: StoreLike, file: string, field: string, value: string, all = false) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const flags = all ? 'gm' : 'm';
  fs.writeFileSync(target, text.replace(new RegExp(`^- ${field}: .*$`, flags), `- ${field}: ${value}`), 'utf8');
  store.refresh();
}

/**
 * Set a field on a block, adding the line when the block does not carry it.
 *
 * A field rendered with an empty value can still appear as `- target: ` with
 * nothing after the colon, so the fixture has to replace that line when it is
 * there and only insert when it is not.
 */
export function setField(store: StoreLike, file: string, id: string, field: string, value: string) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const block = new RegExp(`(## \\[${id}\\] \\S+\\n)([\\s\\S]*?)(?=\\n## \\[|\\n<!-- end)`);
  const found = block.exec(text);
  assert.ok(found !== null, `block ${id} is in ${file}`);
  const line = new RegExp(`^- ${field}: .*$`, 'im');
  const body = line.test(found[2]!) ? found[2]!.replace(line, `- ${field}: ${value}`) : `\n- ${field}: ${value}\n${found[2]!}`;
  fs.writeFileSync(target, text.replace(block, `$1${body}`), 'utf8');
  store.refresh();
}

/**
 * A store holding one entry past the threshold, with the promotion the store
 * created for it.
 *
 * @param {object} [options]
 * @returns {{store: object, dir: string, agents: string, entryId: string, promoId: string, config: object}}
 */
export function storeWithPromotion(options: StoreWithPromotionOptions = {}) {
  const dir = tempDir();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, '# About the user\n\n- A fact that was already here.\n', 'utf8');
  const store = openStore({ dir });
  store.ensure();
  const first = store.log(lesson).entry;
  rewriteField(store, 'LEARNINGS.md', 'Count', '3');
  rewriteField(store, 'LEARNINGS.md', 'Tasks', '3');
  rewriteField(store, 'LEARNINGS.md', 'First', '2026-11-01');
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-11-20');
  const promo = store.createPromotion(first.id);
  assert.ok(promo !== undefined, 'the fixture reached the promotion threshold');
  const config: SweepConfigLike = {
    promotion: { agentsFile: agents, ...(options.promotion ?? {}) },
    ...(options.autoResolve ? { autoResolve: options.autoResolve } : {}),
  };
  return { store, dir, agents, entryId: first.id, promoId: promo.id, config };
}

/**
 * A store with one plain entry and no promotion, for the closing rules.
 *
 * @param {object} [options]
 * @returns {{store: object, dir: string, entryId: string, config: object}}
 */
export function storeWithEntry(options: StoreWithEntryOptions = {}) {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log(lesson).entry;
  const config: SweepConfigLike = {
    promotion: { agentsFile: path.join(dir, 'AGENTS.md') },
    autoResolve: { enabled: true, afterDays: 7, ...(options.autoResolve ?? {}) },
    ...(options.promotion ? { promotion: options.promotion } : {}),
  };
  return { store, dir, entryId: entry.id, config };
}

/** Run the sweep over the given store and config. */
export const run = (store: StoreLike, config: SweepConfigLike, dshHome?: string) => sweep(store, { config, dshHome: dshHome ?? '' });
