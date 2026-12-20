/**
 * Path-scoped rules.
 *
 * A rule in AGENTS.md is injected into every session. A rule in
 * `$DSH_HOME/rules/<name>.md` carries a `paths` list and is injected only after
 * the agent reads, writes or edits a file that matches one of the globs. The
 * section arrives on the next request, which is the same compromise the market's
 * scoped-rules plugin makes: the file is already open when the event is seen.
 *
 * The loader is deliberately small: frontmatter, a glob matcher and a text
 * builder. No dependency, no network and no execution of the rule body.
 *
 * @module dsh-self-improvement/scoped
 */
import type { ConfigShape, LoggerLike } from './types.js';
/** Tools whose `file_path` can trigger a scoped rule. */
export declare const PATH_TOOLS: string[];
/** Frontmatter values of one scoped rule file: scalars, or the `paths` list. */
export interface ScopedMeta {
    name?: string;
    description?: string;
    paths?: string[];
    [key: string]: string | string[] | undefined;
}
/** One parsed scoped rule file: frontmatter plus body. */
export interface ParsedScoped {
    meta: ScopedMeta;
    body: string;
}
/** One scoped rule loaded from `$DSH_HOME/rules/`. */
export interface ScopedRule {
    id: string;
    name: string;
    description: string;
    paths: string[];
    rule: string;
    file: string;
}
/** Per-session scoped-rule state: the rule ids already activated. */
export interface ScopedSessionState {
    scoped: Set<string>;
}
/** Options of `observeToolCall`. */
export interface ObserveToolCallOptions {
    session?: {
        id?: unknown;
        cwd?: unknown;
        header?: {
            cwd?: unknown;
        };
    };
    event?: {
        data?: {
            name?: unknown;
            arguments?: unknown;
        };
    };
    dshHome?: string;
    stateOf?: (id: string) => ScopedSessionState;
    logger?: LoggerLike;
}
/** Options of `scopedPrompt`. */
export interface ScopedPromptOptions {
    dshHome?: string;
    config?: Partial<ConfigShape>;
    context?: {
        agent?: {
            session?: {
                id?: unknown;
            };
        };
    };
    stateOf?: (id: string) => ScopedSessionState;
}
/**
 * Parse the small frontmatter this plugin writes.
 */
export declare function parseScopedText(text: string): ParsedScoped | undefined;
/**
 * Read the scoped rules from disk.
 */
export declare function loadScopedRules(dshHome: string): ScopedRule[];
/**
 * Turn one glob into an anchored regular expression.
 *
 * `**\/` matches zero or more directories, so `src/**\/*.go` also matches
 * `src/main.go`. A glob without a slash is matched against the basename at any
 * depth, the same way the harness glob tool describes it.
 *
 *
 */
export declare function globToRegExp(glob: string): RegExp;
/**
 * Whether one glob matches a file path.
 */
export declare function pathMatches(glob: string, filePath: string, cwd: string): boolean;
/**
 * Rules that match one file path.
 */
export declare function matchingRules(rules: ScopedRule[], filePath: string, cwd: string): ScopedRule[];
/**
 * Observe one `tool/call` and remember the rules it activates.
 *
 * Returns the ids activated by this call.
 */
export declare function observeToolCall({ session, event, dshHome, stateOf, logger }?: ObserveToolCallOptions): string[];
/**
 * The system prompt section for the rules activated in this session.
 */
export declare function scopedPrompt({ dshHome, config, context, stateOf }?: ScopedPromptOptions): string;
