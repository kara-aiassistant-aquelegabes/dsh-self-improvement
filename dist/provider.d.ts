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
import type { LoggerLike } from './types.js';
/** Provider name shown in logs and used to label the source. */
export declare const PROVIDER_NAME = "self-improvement";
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
export declare function parseFrontmatter(raw: string | null | undefined): {
    data: Record<string, string>;
    body: string;
};
/**
 * Read and validate a skill file.
 *
 * @param {string} file
 * @returns {{name: string, description: string, whenToUse?: string, content: string}|undefined}
 */
export declare function readSkillFile(file: string): SkillFile | undefined;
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
export declare function createSkillProvider({ file, logger, languageOf }: SkillProviderOptions): {
    name: string;
    list(): Promise<unknown[]>;
    get(): Promise<unknown>;
};
