/**
 * Promotion proposals.
 *
 * A promotion is the moment a pattern stops being a note and becomes behaviour:
 * a line in AGENTS.md, a project rule, or a skill. The plugin never writes those
 * files itself. It builds the exact snippet, names the exact path, hashes what
 * is there now, and hands the decision to a person; the agent applies the edit
 * with its ordinary file tools after that person says yes.
 *
 * @module dsh-self-improvement/promote
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { slug } from './store.js';
import { RULE_MAX_CHARS, agentsSnippet, ruleProblem } from './rules.js';

/** Destinations a promotion can target. */
export const TARGETS = ['agents-global', 'agents-project', 'agents-scoped', 'skill'];

// The bar for a rule lives in `rules.js`, because the automatic path applies one
// and this path only proposes one. Re-exported here so the vocabulary has one
// home and the imports that predate it keep working.
export { RULE_MAX_CHARS, agentsSnippet, ruleProblem };

/**
 * Where a target lives.
 *
 * `agents-global` follows the configured agents file when there is one: the
 * automatic path writes to `promotion.agentsFile`, and a proposal that named a
 * different file would hand the agent an instruction pointing at a path the
 * plugin does not use.
 *
 * @param {string} target
 * @param {{dshHome: string, cwd: string, pattern: string, agentsFile?: string}} context
 * @returns {{path: string, kind: string}}
 */
export function resolveTarget(target, context) {
  const dshHome = context.dshHome;
  const cwd = context.cwd ?? process.cwd();
  switch (target) {
    case 'agents-global': {
      const configured = String(context.agentsFile ?? '').trim();
      return { path: configured.length > 0 ? path.resolve(configured) : path.join(dshHome, 'AGENTS.md'), kind: 'agents' };
    }
    case 'agents-project':
      return { path: path.join(cwd, 'AGENTS.md'), kind: 'agents' };
    case 'agents-scoped': {
      const name = slug(context.pattern ?? '', 40) || 'learned-rule';
      return { path: path.join(dshHome, 'rules', `${name}.md`), kind: 'scoped', name };
    }
    case 'skill': {
      const name = slug(context.pattern ?? '', 40) || 'learned-rule';
      return { path: path.join(dshHome, 'skills', name, 'SKILL.md'), kind: 'skill', name };
    }
    default:
      throw new Error(`unknown promotion target "${target}": use ${TARGETS.join(', ')}`);
  }
}

/**
 * Read a target file, treating absence as empty.
 *
 * @param {string} file
 * @returns {string}
 */
export function readTarget(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

/**
 * Stable short hash, so a proposal can be checked against the file it read.
 *
 * @param {string} text
 * @returns {string}
 */
export function hashOf(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 16);
}

/**
 * A whole SKILL.md, for a rule that is too big for one line.
 *
 * @param {object} entry @param {string} rule @param {string} name
 * @returns {string}
 */
export function skillDocument(entry, rule, name) {
  const description = String(rule)
    .replace(/\s*\n\s*/g, ' ')
    .trim()
    .slice(0, 900)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  return `---
name: ${name}
description: "${description}"
---

# ${name.replace(/-/g, ' ')}

## When to use

${String(entry.summary ?? '').trim() || 'When the situation described by the rule appears.'}

## Rule

${rule.trim()}

## Why

${String(entry.sections?.details ?? entry.details ?? '').trim() || 'Captured from repeated experience.'}

## How to check

Before treating this kind of task as done, apply the rule and say what changed.
If the situation differs in a way that changes the right action, follow the
situation and log what happened with \`learning_log\`.

## Example

${String(entry.sections?.details ?? entry.details ?? '').split('\n')[0].trim().slice(0, 600) || 'No example recorded.'}

## Evidence

- Entry: ${entry.id}
- Sightings: ${entry.fields?.count ?? entry.count ?? '1'}
- Memory: ${entry.memory ?? entry.fields?.memory ?? 'lesson'}${entry.quote ? `\n- Quote: ${String(entry.quote).replace(/\s*\n\s*/g, ' ').trim()}` : ''}${entry.session ? `\n- Session: ${entry.session}` : ''}
`;
}

/**
 * Normalize the paths a scoped rule applies to.
 *
 * @param {string|string[]|undefined} value
 * @returns {string[]}
 */
export function normalizePaths(value) {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(/[,\n]/);
  const out = [];
  for (const item of raw) {
    const clean = String(item ?? '')
      .trim()
      .replace(/^["']|["']$/g, '')
      .replace(/\\/g, '/')
      .replace(/\s+/g, '');
    if (clean.length === 0) continue;
    if (!out.includes(clean)) out.push(clean);
    if (out.length >= 20) break;
  }
  return out;
}

/**
 * A scoped rule file, with its path globs in the frontmatter.
 *
 * @param {object} entry @param {string} rule @param {string} name @param {string[]} paths
 * @returns {string}
 */
export function scopedDocument(entry, rule, name, paths) {
  const description = String(rule)
    .replace(/\s*\n\s*/g, ' ')
    .trim()
    .slice(0, 500)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  return `---
name: ${name}
description: "${description}"
paths: ${JSON.stringify(paths)}
---

# ${name.replace(/-/g, ' ')}

${String(rule).trim()}
`;
}

/**
 * Build the proposal for one entry.
 *
 * @param {object} entry - an entry row from the store.
 * @param {string} target
 * @param {{dshHome: string, cwd: string, rule: string}} context
 * @returns {object}
 */
export function buildProposal(entry, target, context) {
  const problem = ruleProblem(context.rule);
  if (problem !== undefined) throw new Error(problem);
  const resolved = resolveTarget(target, { ...context, pattern: entry.pattern ?? entry.fields?.pattern ?? '' });
  const paths = normalizePaths(context.paths);
  if (resolved.kind === 'scoped' && paths.length === 0) {
    throw new Error('a scoped rule needs at least one path glob, for example **/*.go');
  }
  const current = readTarget(resolved.path);
  const snippet =
    resolved.kind === 'skill'
      ? skillDocument(entry, context.rule, resolved.name)
      : resolved.kind === 'scoped'
        ? scopedDocument(entry, context.rule, resolved.name, paths)
        : agentsSnippet(entry, context.rule);
  const exists = current.length > 0;
  const present = exists && current.includes(context.rule.trim());
  return {
    target,
    path: resolved.path,
    paths,
    exists,
    alreadyPresent: present,
    currentHash: hashOf(current),
    snippet,
    instructions:
      resolved.kind === 'skill'
        ? `Write the snippet to ${resolved.path}. It becomes a skill named ${resolved.name} on the next catalog read.`
        : resolved.kind === 'scoped'
          ? `Write the snippet to ${resolved.path}. It is injected only when the agent reads or edits a file matching ${paths.join(', ')}.`
          : `Append the snippet to the part of ${resolved.path} that covers ${entry.area ?? 'this work'}, or under a "## Learned rules" heading at the end. It is injected into every session, so keep it one line.`,
  };
}
