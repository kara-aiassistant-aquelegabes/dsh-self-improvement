/**
 * Ruleset routes for the panel: the GET /ruleset status read and the
 * POST /ruleset/export policy write, extracted as pure status/payload
 * functions so the dispatch in route.ts stays small.
 *
 * @module dsh-self-improvement/route-ruleset
 */
import type { RouteDeps } from './route.js';
/** GET /ruleset: report availability and freshness of the generated policy. */
export declare function rulesetStatus(deps: RouteDeps): {
    status: number;
    payload: unknown;
};
/** POST /ruleset/export: regenerate the policy file from accepted rules. */
export declare function rulesetExport(deps: RouteDeps): {
    status: number;
    payload: unknown;
};
/** GET /ruleset/candidates: applied or verified promotions that carry no check yet. */
export declare function rulesetCandidatesRoute(deps: RouteDeps): {
    status: number;
    payload: unknown;
};
/**
 * POST /ruleset/check: attach a generated check to one applied promotion,
 * save it in the store, then export the policy. An export failure never
 * rolls the saved check back; the payload says so instead.
 */
export declare function rulesetSaveCheck(deps: RouteDeps, body: Record<string, unknown>): {
    status: number;
    payload: unknown;
};
