/**
 * Reading and rewriting the global agents file for a promotion.
 *
 * Split mechanically from `sweep.ts`: target resolution, backup keeping,
 * atomic writes, and the insert/remove/replace rule operations. `flat` lives
 * here and is imported by `target-files.ts` for its presence check.
 *
 * @module dsh-self-improvement/agents-file
 */
import type { LoggerLike } from './types.js';
/** Plugin configuration fields the sweep reads. */
export interface SweepConfigLike {
    promotion?: {
        autoApply?: boolean;
        agentsFile?: string;
        maxPerRun?: number | string;
        windowDays?: number | string;
        minTasks?: number | string;
        reviewAfterDays?: number | string;
    };
    autoResolve?: {
        enabled?: boolean;
        afterDays?: number | string;
    };
}
/** File written by one apply path. */
export interface WrittenFile {
    path: string;
    created: boolean;
    backup?: string | undefined;
}
/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
export declare function errorMessage(error: unknown): string;
/** Backups of the agents file kept beside it, newest last. */
export declare const AGENTS_BACKUPS_KEPT: number;
/**
 * The agents file a sweep writes, or `''` when automatic application is off.
 */
export declare function agentsTargetOf(config: SweepConfigLike | undefined | null, dshHome: string): string;
export declare function readOrEmpty(file: string): string;
/**
 * Remove one bullet from an agents file, with the same backup and atomic write
 * the apply path uses. A missing line is reported, never treated as success.
 */
export declare function removeRuleRaw(target: string, rule: string, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
export declare function removeRule(target: string, rule: string, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
/**
 * Replace the rule text of one bullet, keeping its indentation and provenance.
 */
export declare function replaceRuleRaw(target: string, oldRule: string, newRule: unknown, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
export declare function insertUnderHeading(target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike): WrittenFile;
export declare function replaceRule(target: string, oldRule: string, newRule: unknown, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
/**
 * Flatten text to the characters that carry meaning, for a presence check.
 */
export declare function flat(text: unknown): string;
