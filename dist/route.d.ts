/**
 * HTTP surface for the panel.
 *
 * The browser cannot reach a bundle's internals, so the panel reads and writes
 * one same-origin JSON route. Every path it accepts is fixed: no file path
 * arrives from the client, no raw file access, a 64 KB body cap, and writes that
 * go through the store, which keeps backups and refuses invalid values.
 *
 * The check on the caller is same-origin, not authentication. `trusted()` rejects
 * a cross-site request and a mismatched Origin, and accepts a request that
 * carries no Origin header at all, which is what a local process sends. So the
 * guard stops a hostile page in the browser; it does not stop anything that can
 * already run on this host, including the agent itself. That is by design: the
 * route changes settings and records decisions, and the process that composes
 * this plugin is the same process that owns the store.
 *
 * @module dsh-self-improvement/route
 */
import type { JudgeFileConfig } from './judge/settings.js';
import type { RuleReviewItem } from './judge/prompt.js';
import type { ReviewRulesResult as JudgeReviewRulesResult } from './judge/index.js';
import type { ConfigShape, LoggerLike, StoreLike } from './types.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
/** Route prefix registered on the host web server. */
export declare const PREFIX = "/self-improvement";
/** Judge config file shape the route reads and rewrites. */
export type JudgeConfigFile = JudgeFileConfig;
/** Result of a judge rule review pass, as the judge engine reports it. */
export type ReviewRulesResult = JudgeReviewRulesResult;
/** Result of one judge run. */
export interface JudgeRunResult {
    busy?: boolean;
    ok?: boolean;
    problem?: string;
}
/** Judge surface the routes call. */
export interface RouteJudge {
    config(): {
        config: JudgeFileConfig;
        source: string;
        problem?: string;
    };
    resolveModels(config: unknown): {
        models: unknown[];
        source: string;
    };
    status?: () => object;
    probeFast(fast: unknown): Promise<unknown>;
    start?(request: {
        ids?: string[];
        limit?: number;
        force?: boolean;
    }): Promise<JudgeRunResult>;
    judge(request: {
        ids?: string[];
        limit?: number;
        force?: boolean;
    }): Promise<JudgeRunResult>;
    reviewRules?(request: {
        items?: RuleReviewItem[];
    }): Promise<JudgeReviewRulesResult>;
}
/** Dependencies for `createRouteHandler`. */
export interface RouteDeps {
    store: StoreLike;
    config?: ConfigShape | (() => ConfigShape);
    version: string;
    dshHome?: string;
    languages?: string[];
    logger?: LoggerLike;
    health?: () => Record<string, unknown>;
    judge?: RouteJudge;
    judgeModels?: () => Promise<unknown[]> | unknown[];
    defaultModel?: () => unknown;
    workspaceRoots?: () => string[];
    setLanguage?: (value: string) => Promise<string>;
    setMode?: (value: string) => Promise<string>;
    setConfig?: (patch: Record<string, unknown>) => Promise<unknown>;
    onApplied?: () => void;
}
/**
 * The last few judgment lines, for the panel's "what happened" line.
 *
 * @param {string} dir @param {number} count
 * @returns {Array<object>}
 */
export declare function readJudgeLog(dir: string, count?: number): unknown[];
/**
 * @param {object} deps
 * @param {object} deps.store
 * @param {object} deps.config
 * @param {string} deps.version
 * @param {object} [deps.logger]
 * @param {() => object} [deps.health]
 * @param {(value: string) => Promise<string>} [deps.setLanguage]
 * @param {(value: string) => Promise<string>} [deps.setMode]
 * @param {(patch: object) => Promise<object>} [deps.setConfig]
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 */
export declare function createRouteHandler(deps: RouteDeps): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
