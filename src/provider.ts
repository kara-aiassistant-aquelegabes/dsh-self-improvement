/**
 * The bundled skill, exposed as a skill provider.
 *
 * Reading the file from disk on every catalog lookup means the skill can be
 * improved in place: an edit to skill/SKILL.md is the new skill on the next
 * turn, with no reinstall and no restart. A project copy of the same name still
 * wins, because project entries outrank plugin entries.
 *
 * @module dsh-self-improvement/provider
 */

import fs from 'node:fs';
import { languageDirective } from './language.js';
import type { LoggerLike } from './types.js';

/** Provider name shown in logs and used to label the source. */
export const PROVIDER_NAME = 'self-improvement';

/** A plugin-provided skill ranks below any project copy. */
const RANK = 50;

/** A validated skill file: frontmatter fields plus the body. */
export interface SkillFile {
  name: string;
  description: string;
  whenToUse?: string;
  content: string;
}

/** Options for `createSkillProvider`. */
export interface SkillProviderOptions {
  file: string;
  logger?: LoggerLike;
  languageOf?: () => unknown;
}

/**
 * Parse the small frontmatter subset skill files use.
 *
 * @param {string} raw
 * @returns {{data: Record<string, string>, body: string}}
 */
export function parseFrontmatter(raw: string | null | undefined): { data: Record<string, string>; body: string } {
  const text = String(raw ?? '');
  if (!text.startsWith('---')) return { data: {}, body: text.trim() };
  const end = text.indexOf('\n---', 3);
  if (end < 0) return { data: {}, body: text.trim() };
  const header = text.slice(3, end);
  const body = text.slice(end + 4).replace(/^\n+/, '');
  const data: Record<string, string> = {};
  for (const line of header.split('\n')) {
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line.trim());
    if (match === null) continue;
    data[match[1] as string] = (match[2] as string).replace(/^["']|["']$/g, '').trim();
  }
  return { data, body: body.trim() };
}

/**
 * Read and validate a skill file.
 *
 * @param {string} file
 * @returns {{name: string, description: string, whenToUse?: string, content: string}|undefined}
 */
export function readSkillFile(file: string): SkillFile | undefined {
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
  const { data, body } = parseFrontmatter(raw);
  const name = String(data.name ?? '').trim();
  const description = String(data.description ?? '').trim();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || description.length === 0) return undefined;
  return {
    name,
    description,
    ...(data.whenToUse !== undefined ? { whenToUse: data.whenToUse } : {}),
    content: body,
  };
}

/**
 * Build the provider object `ctx.skills.registerProvider` expects.
 *
 * The language instruction is appended to the content, not to the file, so the
 * skill on disk stays one canonical document while the deployment decides which
 * language the entries are written in.
 *
 * @param {object} options
 * @param {string} options.file - absolute path to SKILL.md.
 * @param {object} [options.logger]
 * @param {() => unknown} [options.languageOf] - current language setting.
 */
export function createSkillProvider({ file, logger, languageOf }: SkillProviderOptions): {
  name: string;
  list(): Promise<unknown[]>;
  get(): Promise<unknown>;
} {
  let cached: { mtimeMs: number; skill: SkillFile | undefined } = { mtimeMs: -1, skill: undefined };

  /** Load and validate the skill file, re-reading only when it changed. */
  function load(): SkillFile | undefined {
    let mtimeMs = -1;
    try {
      mtimeMs = fs.statSync(file).mtimeMs;
    } catch {
      return undefined;
    }
    if (cached.mtimeMs === mtimeMs) return cached.skill;
    const skill = readSkillFile(file);
    if (skill === undefined) logger?.warn?.(`skill file ${file} is missing a valid name or description`);
    cached = { mtimeMs, skill };
    return skill;
  }

  return {
    name: PROVIDER_NAME,
    async list() {
      const skill = load();
      if (skill === undefined) return [];
      return [
        {
          name: skill.name,
          description: skill.description,
          ...(skill.whenToUse !== undefined ? { whenToUse: skill.whenToUse } : {}),
          invocation: { modelInvocable: true, userInvocable: true },
          source: 'plugin',
          provider: PROVIDER_NAME,
          rank: RANK,
          path: file,
        },
      ];
    },
    async get() {
      const skill = load();
      if (skill === undefined) return undefined;
      const directive = typeof languageOf === 'function' ? languageDirective(languageOf()) : '';
      return {
        name: skill.name,
        description: skill.description,
        ...(skill.whenToUse !== undefined ? { whenToUse: skill.whenToUse } : {}),
        invocation: { modelInvocable: true, userInvocable: true },
        source: 'plugin',
        provider: PROVIDER_NAME,
        path: file,
        content: directive.length === 0 ? skill.content : `${skill.content}\n\n## Language\n\n${directive}\n`,
      };
    },
  };
}
