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

/** Destinations a promotion can target. */
export const TARGETS = ['agents-global', 'agents-project', 'skill'];

/** A rule longer than this is a paragraph, and paragraphs do not get followed. */
export const RULE_MAX_CHARS = 320;

/**
 * Where a target lives.
 *
 * @param {string} target
 * @param {{dshHome: string, cwd: string, pattern: string}} context
 * @returns {{path: string, kind: string}}
 */
export function resolveTarget(target, context) {
  const dshHome = context.dshHome;
  const cwd = context.cwd ?? process.cwd();
  switch (target) {
    case 'agents-global':
      return { path: path.join(dshHome, 'AGENTS.md'), kind: 'agents' };
    case 'agents-project':
      return { path: path.join(cwd, 'AGENTS.md'), kind: 'agents' };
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
 * Why a rule is unusable, or undefined when it is fine.
 *
 * @param {string} rule
 * @returns {string|undefined}
 */
export function ruleProblem(rule) {
  const text = String(rule ?? '').trim();
  if (text.length === 0) return 'the rule is empty';
  if (text.length > RULE_MAX_CHARS) return `the rule is ${text.length} characters, above ${RULE_MAX_CHARS}`;
  if (text.split('\n').filter((line) => line.trim().length > 0).length > 2) return 'the rule has more than two lines';
  if (/^(maybe|consider|perhaps|try to)\b/i.test(text.replace(/^[-*]\s*/, ''))) {
    return 'the rule hedges: start it with the action, not with "consider" or "try to"';
  }
  return undefined;
}

/**
 * The one line that goes into an AGENTS.md file.
 *
 * @param {object} entry @param {string} rule
 * @returns {string}
 */
export function agentsSnippet(entry, rule) {
  const count = entry.fields?.count ?? entry.count ?? '1';
  const first = entry.fields?.first ?? entry.first ?? '';
  const id = entry.id ?? entry.fields?.id ?? '';
  return `- ${rule.trim()} (${id}, seen ${count}x${first.length > 0 ? ` since ${first}` : ''})`;
}

/**
 * A whole SKILL.md, for a rule that is too big for one line.
 *
 * @param {object} entry @param {string} rule @param {string} name
 * @returns {string}
 */
export function skillDocument(entry, rule, name) {
  const description = String(rule).replace(/\s*\n\s*/g, ' ').trim().slice(0, 900);
  return `---
name: ${name}
description: "Use when ${description.replace(/^(\w)/, (c) => c.toLowerCase())}"
---

# ${name.replace(/-/g, ' ')}

## Rule

${rule.trim()}

## Why

${String(entry.sections?.details ?? entry.details ?? '').trim() || 'Captured from repeated experience.'}

## Evidence

- Entry: ${entry.id}
- Sightings: ${entry.fields?.count ?? entry.count ?? '1'}

## When it applies

Read this before the kind of task described in the rule. If the situation
differs in a way that changes the right action, follow the situation, not this
file, and log what happened with \`learning_log\`.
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
  const current = readTarget(resolved.path);
  const snippet = resolved.kind === 'skill' ? skillDocument(entry, context.rule, resolved.name) : agentsSnippet(entry, context.rule);
  const exists = current.length > 0;
  const present = exists && current.includes(context.rule.trim());
  return {
    target,
    path: resolved.path,
    exists,
    alreadyPresent: present,
    currentHash: hashOf(current),
    snippet,
    instructions:
      resolved.kind === 'skill'
        ? `Write the snippet to ${resolved.path}. It becomes a skill named ${resolved.name} on the next catalog read.`
        : `Append the snippet to the part of ${resolved.path} that covers ${entry.area ?? 'this work'}, or under a "## Learned rules" heading at the end. It is injected into every session, so keep it one line.`,
  };
}
