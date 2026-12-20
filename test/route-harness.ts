import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { createRouteHandler } from '../dist/route.js';
import { openStore } from '../dist/store.js';
import type { RouteJudge } from '../dist/route.js';
import type { ConfigShape } from '../dist/types.js';
import type { RuleReviewItem } from '../dist/judge/prompt.js';

interface StartOptions {
  noModeSetter?: boolean;
  dshHome?: string;
  mode?: string;
  agentsFile?: string;
  review?: Partial<ConfigShape['review']>;
  setConfig?: (patch: Record<string, unknown>) => Promise<unknown>;
  judge?: unknown;
}

const servers: http.Server[] = [];
after(() => {
  for (const server of servers) server.close();
});

/** Start the route handler on an ephemeral port against a temporary store with one entry. */
export async function start(options: StartOptions = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'route-'));
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    summary: 'Claimed a pass without reading the exit code.',
    details: 'exit 1',
    action: 'Read the exit code first.',
    pattern: 'verify-exit-code',
  }).entry;
  const modes: string[] = [];
  const setMode =
    options.noModeSetter === true
      ? undefined
      : async (mode: string) => {
          modes.push(mode);
          return mode;
        };
  const handler = createRouteHandler({
    store,
    dshHome: options.dshHome ?? dir,
    // Partial config on purpose: the route reads only these fields.
    config: () => ({
      dataDir: dir,
      promotion: { reviewAfterDays: 30, mode: options.mode ?? 'manual', agentsFile: options.agentsFile ?? '' },
      review: options.review ?? { enabled: true, maxPerRun: 5, includeSkill: true },
      capture: {},
      limits: {},
      panel: { refreshSeconds: 30 },
    }) as unknown as ConfigShape,
    version: '0.1.0-test',
    setMode,
    setConfig: options.setConfig,
    // Fake judge stub: only the methods each test wires are exercised.
    judge: options.judge as RouteJudge | undefined,
  });
  const server = http.createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('test server has no TCP port');
  const port = address.port;
  return { base: `http://127.0.0.1:${port}/self-improvement`, store, entry, dir, modes };
}
