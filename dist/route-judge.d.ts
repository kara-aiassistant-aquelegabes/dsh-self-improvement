/**
 * Judge routes for the panel: the GET /judge status read and the POST /judge
 * operations, extracted as status/payload functions so the dispatch in
 * route.ts stays small.
 *
 * @module dsh-self-improvement/route-judge
 */
import type { JudgeFileConfig } from './judge/settings.js';
import type { RuleReviewItem } from './judge/prompt.js';
import type { ReviewRulesResult as JudgeReviewRulesResult } from './judge/index.js';
import type { RouteDeps } from './route.js';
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
/** Judge status for GET /judge: config, resolved models, limits and recent log. */
export declare function judgeStatus(deps: RouteDeps): Promise<{
    status: number;
    payload: unknown;
}>;
/** POST /judge ops: save, reset-prompt, probe-fast and run. */
export declare function judgeOp(deps: RouteDeps, body: Record<string, unknown>): Promise<{
    status: number;
    payload: unknown;
}>;
