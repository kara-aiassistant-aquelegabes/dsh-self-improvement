#!/usr/bin/env node
/**
 * Syntax check every shipped JavaScript file. The repository has no bundler or
 * TypeScript step; this is the cheapest gate that catches a broken import, an
 * unbalanced template string and a typo that a unit test may not load.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const roots = [path.resolve('lib'), path.resolve('scripts'), path.resolve('client/src')];
const files = [path.resolve('client.js')];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(?:mjs|js)$/.test(entry.name)) files.push(full);
  }
}

for (const root of roots) {
  if (fs.existsSync(root)) walk(root);
}

let failed = 0;
for (const file of files.sort()) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    failed += 1;
    process.stderr.write(`check failed: ${path.relative(process.cwd(), file)}\n${error?.stderr?.toString?.() ?? error}\n`);
  }
}
console.log(`checked ${files.length} files, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
