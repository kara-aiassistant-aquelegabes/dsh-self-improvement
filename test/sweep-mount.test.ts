/**
 * Mount-level behaviour of the maintenance pass.
 *
 * The sweep module is tested on its own; this file checks the wiring: that the
 * plugin calls it on mount, that a failure inside it does not stop the plugin
 * from loading, and that the switches default to off when the configuration says
 * nothing.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { apply } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { openStore } from '../dist/store.js';
import type { PluginContext, WebServerLike } from '../dist/types.js';

/** Fake mount context: the web server slot stays writable so a test can spy on registration. */
type FakeContext = Omit<PluginContext, 'webServer'> & { webServer?: WebServerLike };

/** A context with just enough surface for `apply` to mount. */
function fakeContext(): FakeContext {
  const ctx = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    get: () => undefined,
    on: () => () => {},
    effect: () => {},
    webServer: { register: () => () => {} },
    tools: { register: () => () => {} },
  };
  return ctx;
}

/** Create a fresh temporary directory for one sweep-mount test. */
function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sweep-mount-'));
}

const lesson = {
  type: 'correction',
  summary: 'Claimed a pass while the command exited 1.',
  details: 'The runner printed FAILED.',
  action: 'Read the exit code before claiming a pass.',
  pattern: 'verify-exit-code',
};

/**
 * A store with one entry past the threshold and the promotion it produced,
 * written to disk before the plugin mounts.
 */
function seedPromotion(dir: string): { entryId: string; promoId: string } {
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log(lesson).entry;
  const file = path.join(dir, 'LEARNINGS.md');
  const text = fs
    .readFileSync(file, 'utf8')
    .replace(/^- Count: .*$/m, '- Count: 3')
    .replace(/^- Tasks: .*$/m, '- Tasks: 3')
    .replace(/^- First: .*$/m, '- First: 2026-11-01')
    .replace(/^- Last: .*$/m, '- Last: 2026-11-20');
  fs.writeFileSync(file, text, 'utf8');
  store.refresh();
  const promo = store.createPromotion(entry.id);
  assert.ok(promo !== undefined);
  return { entryId: entry.id, promoId: promo.id };
}

test('the switches are off by default, so mounting writes nothing', () => {
  const dir = tempDir();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, '# Notes\n\n- An existing fact.\n', 'utf8');
  seedPromotion(dir);
  resetLiveConfig();
  apply(fakeContext(), { dataDir: dir, exposeSkill: false, promotion: { agentsFile: agents } });
  assert.equal(fs.readFileSync(agents, 'utf8'), '# Notes\n\n- An existing fact.\n');
  const store = openStore({ dir });
  assert.equal(store.get(fs.readdirSync(dir).includes('PROMOTIONS.md') ? store.search({ type: 'promotion', limit: 1 }).entries[0]!.id : '')!.state, 'pending');
});

test('mounting with autoApply on applies the promotion it finds', () => {
  const dir = tempDir();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, '# Notes\n\n- An existing fact.\n', 'utf8');
  const { entryId, promoId } = seedPromotion(dir);
  resetLiveConfig();
  apply(fakeContext(), {
    dataDir: dir,
    exposeSkill: false,
    promotion: { autoApply: true, agentsFile: agents },
  });
  const written = fs.readFileSync(agents, 'utf8');
  assert.match(written, /Read the exit code before claiming a pass\./);
  assert.match(written, /An existing fact\./, 'the earlier content survives');
  const store = openStore({ dir });
  assert.equal(store.get(promoId)!.state, 'applied');
  assert.equal(store.get(entryId)!.status, 'promoted');
});

test('a sweep that throws does not keep the plugin from mounting', () => {
  const dir = tempDir();
  seedPromotion(dir);
  resetLiveConfig();
  // A path whose parent is a file: the write fails, and the mount has to survive
  // it. The plugin reports the store as mounted instead of going down with the
  // optional feature.
  const blocker = path.join(dir, 'blocker');
  fs.writeFileSync(blocker, 'not a directory\n', 'utf8');
  const warnings: string[] = [];
  const ctx = fakeContext();
  let mounted = false;
  ctx.logger = () => ({
    info() {},
    warn: (line: string) => {
      warnings.push(String(line));
    },
    error() {},
  });
  ctx.webServer = {
    register: () => {
      mounted = true;
      return () => {};
    },
  };
  apply(ctx, {
    dataDir: dir,
    exposeSkill: false,
    promotion: { autoApply: true, agentsFile: path.join(blocker, 'AGENTS.md') },
  });
  assert.equal(mounted, true, 'the route was registered despite the failing sweep');
  assert.equal(
    warnings.some((line) => /sweep failed|automatic application stopped/.test(line)),
    true,
    'the failure was reported instead of hidden',
  );
  const store = openStore({ dir });
  const promo = store.search({ type: 'promotion', limit: 1 }).entries[0]!;
  assert.equal(promo.state, 'pending', 'a failed write leaves the promotion for a person');
});
