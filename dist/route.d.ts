import type { JudgeConfigFile, JudgeRunResult, ReviewRulesResult, RouteJudge } from './route-judge.js';
import type { ConfigShape, LoggerLike, StoreLike } from './types.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
export { readJudgeLog } from './judge/log.js';
export type { JudgeConfigFile, JudgeRunResult, ReviewRulesResult, RouteJudge };
/** Route prefix registered on the host web server. */
export declare const PREFIX = "/self-improvement";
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
/** Build the panel HTTP handler, rejecting bad URLs, unknown prefixes and untrusted origins before dispatching GET or POST requests. */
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
