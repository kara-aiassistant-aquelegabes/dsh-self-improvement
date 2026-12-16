#!/usr/bin/env node
/**
 * Bundle the panel source into the single client.js the DSH client loader
 * registers. React stays external: the loader's factory receives it through
 * `require('react')`, so it must not be bundled.
 */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await build({
  entryPoints: [path.join(root, 'client/src/index.js')],
  outfile: path.join(root, 'client.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  external: ['react', '@deepseek-ai/dsh-client-ui-primitives/client'],
  legalComments: 'none',
  banner: { js: '/* Generated from client/src by `npm run build:client`. Edit the source, not this file. */' },
});
console.log('client.js built');
