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
import type { RuleSourceEntry } from './rules.js';

/** Destinations a promotion can target. */
export const TARGETS = ['agents-global', 'agents-project', 'agents-scoped', 'skill'];

/** Where a promotion target lives, given the plugin and workspace context. */
export interface ResolveTargetContext {
  dshHome: string;
  cwd?: string;
  pattern?: string;
  agentsFile?: string;
}

/** The file a promotion target resolves to; scoped and skill targets carry a name. */
export type ResolvedTarget =
  | { path: string; kind: 'agents' }
  | { path: string; kind: 'scoped'; name: string }
  | { path: string; kind: 'skill'; name: string };

/** The parts of a store entry a proposal document reads. */
export interface ProposalEntry extends RuleSourceEntry {
  id?: string;
  summary?: string;
  details?: string;
  action?: string;
  pattern?: string;
  area?: string;
  memory?: string;
  quote?: string;
  session?: string;
  sections?: { details?: string };
  fields?: { count?: unknown; memory?: string; pattern?: string; id?: string };
}

/** Context for `buildProposal`: where the target lives and the rule text. */
export interface BuildProposalContext {
  dshHome: string;
  cwd?: string;
  rule: string;
  paths?: string | string[];
  pattern?: string;
  agentsFile?: string;
}

/** A built promotion proposal: snippet, target path and application instructions. */
export interface Proposal {
  target: string;
  path: string;
  paths: string[];
  exists: boolean;
  alreadyPresent: boolean;
  currentHash: string;
  snippet: string;
  instructions: string;
}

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
 */
export function resolveTarget(target: string, context: ResolveTargetContext): ResolvedTarget {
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
 */
export function readTarget(file: string): string {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

/**
 * Stable short hash, so a proposal can be checked against the file it read.
 */
export function hashOf(text: string): string {
  return crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 16);
}

/**
 * A whole SKILL.md, for a rule that is too big for one line.
 */
export function skillDocument(entry: ProposalEntry, rule: string, name: string): string {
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

${String(entry.sections?.details ?? entry.details ?? '').split('\n')[0]?.trim().slice(0, 600) || 'No example recorded.'}

## Evidence

- Entry: ${entry.id}
- Sightings: ${entry.fields?.count ?? entry.count ?? '1'}
- Memory: ${entry.memory ?? entry.fields?.memory ?? 'lesson'}${entry.quote ? `\n- Quote: ${String(entry.quote).replace(/\s*\n\s*/g, ' ').trim()}` : ''}${entry.session ? `\n- Session: ${entry.session}` : ''}
`;
}

/**
 * Normalize the paths a scoped rule applies to.
 */
export function normalizePaths(value: string | string[] | null | undefined): string[] {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(/[,\n]/);
  const out: string[] = [];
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
 */
export function scopedDocument(entry: ProposalEntry, rule: string, name: string, paths: string[]): string {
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
 * The entry is an entry row from the store.
 */
export function buildProposal(entry: ProposalEntry, target: string, context: BuildProposalContext): Proposal {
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
