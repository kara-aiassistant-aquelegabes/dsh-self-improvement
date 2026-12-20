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
