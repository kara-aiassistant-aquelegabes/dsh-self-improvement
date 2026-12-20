import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Calls that write their argument straight into the durable inbox log. */
const SPLICING_CALLS = ['steer', 'followup'];

/** Expressions that build an inbox message instead of passing text. */
const MESSAGE_BUILDERS = ['noticeMessage', 'nudgeMessage', 'captureMessage'];

/**
 * Extract the argument of every `agent.steer(...)` / `agent.followup(...)` call.
 *
 * Reads the source character by character instead of matching a regex, because
 * the argument may span lines and may contain its own parentheses.
 *
 * @param {string} source
 * @returns {{call: string, argument: string}[]}
 */
export function splicedArguments(source: string): { call: string; argument: string }[] {
  const found: { call: string; argument: string }[] = [];
  for (const call of SPLICING_CALLS) {
    const needle = `.${call}(`;
    let at = source.indexOf(needle);
    while (at >= 0) {
      let index = at + needle.length;
      let depth = 1;
      let quote: string | undefined;
      for (; index < source.length; index += 1) {
        const char = source[index];
        if (quote !== undefined) {
          if (char === '\\') index += 1;
          else if (char === quote) quote = undefined;
          continue;
        }
        if (char === "'" || char === '"' || char === '`') {
          quote = char;
          continue;
        }
        if (char === '(') depth += 1;
        else if (char === ')') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      found.push({ call, argument: source.slice(at + needle.length, index).trim() });
      at = source.indexOf(needle, index);
    }
  }
  return found;
}

/**
 * Whether one argument builds a message rather than passing text through.
 *
 * An object literal is a message written inline; a call to one of the builders
 * is a message built by name. Anything else (a bare identifier, a template, a
 * concatenation) is text, and text is what corrupts the log.
 *
 * @param {string} argument
 * @returns {boolean}
 */
function buildsMessage(argument: string): boolean {
  if (argument.startsWith('{')) return true;
  return MESSAGE_BUILDERS.some((builder) => argument.startsWith(`${builder}(`));
}

/** Every TypeScript file in `src/`. */
function libFiles(dir: string = path.join(ROOT, 'src')): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...libFiles(child));
    else if (entry.name.endsWith('.ts')) out.push(child);
  }
  return out;
}

test('the scanner finds a bare string argument', () => {
  const source = 'agent.steer(notice);\n';
  assert.deepEqual(splicedArguments(source), [{ call: 'steer', argument: 'notice' }]);
  assert.equal(buildsMessage('notice'), false);
});

test('the scanner survives a multi-line builder call', () => {
  const source = 'agent.steer(\n  noticeMessage(text, "summary"),\n);\n';
  const [found] = splicedArguments(source);
  assert.deepEqual(found, { call: 'steer', argument: 'noticeMessage(text, "summary"),' });
  assert.equal(buildsMessage(found!.argument), true);
});

test('every steer and followup in src/ hands over a message', () => {
  const offenders: string[] = [];
  for (const file of libFiles()) {
    const source = fs.readFileSync(file, 'utf8');
    for (const { call, argument } of splicedArguments(source)) {
      if (buildsMessage(argument)) continue;
      offenders.push(`${path.relative(ROOT, file)}: .${call}(${argument})`);
    }
  }
  assert.deepEqual(
    offenders,
    [],
    'agent.steer writes straight into the durable inbox log: pass a message built by noticeMessage/nudgeMessage, never text',
  );
});
