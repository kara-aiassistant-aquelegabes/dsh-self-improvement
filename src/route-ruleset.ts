/**
 * Ruleset routes for the panel: the GET /ruleset status read and the
 * POST /ruleset/export policy write, extracted as pure status/payload
 * functions so the dispatch in route.ts stays small.
 *
 * @module dsh-self-improvement/route-ruleset
 */

import { exportRulesetPolicy, readRulesetReport, reportSummary, rulesetFreshness, rulesetPaths } from './ruleset.js';
import type { RouteDeps } from './route.js';
import type { ConfigShape } from './types.js';

/** Resolve the effective configuration from a function or a plain object. */
function configOf(deps: RouteDeps): ConfigShape {
  if (typeof deps.config === 'function') return deps.config();
  // A missing object reads as an empty configuration; every access below is
  // optional-chained, exactly as the untyped handler behaved.
  return deps.config ?? ({} as ConfigShape);
}

/** GET /ruleset: report availability and freshness of the generated policy. */
export function rulesetStatus(deps: RouteDeps): { status: number; payload: unknown } {
  const config = configOf(deps);
  if (config.ruleset?.enabled === false) return { status: 200, payload: { enabled: false, available: false } };
  const paths = rulesetPaths(deps.dshHome ?? '');
  const read = readRulesetReport(paths.report);
  return {
    status: 200,
    payload: {
      enabled: true,
      available: read.available,
      reason: read.reason ?? null,
      path: read.path,
      paths,
      ...rulesetFreshness(deps.dshHome ?? ''),
      report: read.available ? reportSummary(read.report) : null,
    },
  };
}

/** POST /ruleset/export: regenerate the policy file from accepted rules. */
export function rulesetExport(deps: RouteDeps): { status: number; payload: unknown } {
  const config = configOf(deps);
  if (config.ruleset?.enabled === false) return { status: 200, payload: { enabled: false, written: false } };
  if (typeof deps.dshHome !== 'string' || deps.dshHome.length === 0) {
    return { status: 501, payload: { error: { code: 'unsupported', message: 'the export needs the DSH home' } } };
  }
  const onlyChecked = config.ruleset?.exportOnlyChecked !== false;
  return { status: 200, payload: exportRulesetPolicy(deps.dshHome, deps.store, deps.logger, { onlyChecked }) };
}
