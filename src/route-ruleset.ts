/**
 * Ruleset routes for the panel: the GET /ruleset status read and the
 * POST /ruleset/export policy write, extracted as pure status/payload
 * functions so the dispatch in route.ts stays small.
 *
 * @module dsh-self-improvement/route-ruleset
 */

import {
  exportRulesetPolicy,
  normalizeCheck,
  readRulesetReport,
  reportSummary,
  rulesetCandidates,
  rulesetCoverage,
  rulesetFreshness,
  rulesetPaths,
} from './ruleset.js';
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
      coverage: rulesetCoverage(deps.store),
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

/** GET /ruleset/candidates: applied or verified promotions that carry no check yet. */
export function rulesetCandidatesRoute(deps: RouteDeps): { status: number; payload: unknown } {
  const config = configOf(deps);
  if (config.ruleset?.enabled === false) return { status: 200, payload: { enabled: false, items: [] } };
  return { status: 200, payload: { enabled: true, items: rulesetCandidates(deps.store) } };
}

/**
 * POST /ruleset/check: attach a generated check to one applied promotion,
 * save it in the store, then export the policy. An export failure never
 * rolls the saved check back; the payload says so instead.
 */
export function rulesetSaveCheck(deps: RouteDeps, body: Record<string, unknown>): { status: number; payload: unknown } {
  const config = configOf(deps);
  if (config.ruleset?.enabled === false) return { status: 200, payload: { enabled: false, saved: false } };
  if (typeof deps.dshHome !== 'string' || deps.dshHome.length === 0) {
    return { status: 501, payload: { error: { code: 'unsupported', message: 'the check save needs the DSH home' } } };
  }
  const id = typeof body.id === 'string' ? body.id : '';
  if (id.length === 0) return { status: 400, payload: { error: { code: 'bad-body', message: 'id is required' } } };
  const rawCheck = body.check;
  if (rawCheck === undefined || rawCheck === null || rawCheck === '') {
    return { status: 400, payload: { error: { code: 'bad-body', message: 'check is required' } } };
  }
  const row = deps.store.get(id);
  if (row === undefined || row.type !== 'promotion') {
    return { status: 404, payload: { error: { code: 'not-found', message: `no promotion ${id}` } } };
  }
  if (row.state !== 'applied' && row.state !== 'verified') {
    return { status: 400, payload: { error: { code: 'bad-state', message: 'only an applied or verified promotion can receive a check' } } };
  }
  let check: string | undefined;
  try {
    check = normalizeCheck(rawCheck);
  } catch (error) {
    return { status: 400, payload: { error: { code: 'bad-body', message: error instanceof Error ? error.message : String(error) } } };
  }
  if (check === undefined) {
    return { status: 400, payload: { error: { code: 'bad-body', message: 'check is required' } } };
  }
  deps.store.update(id, { check });
  try {
    const onlyChecked = config.ruleset?.exportOnlyChecked !== false;
    const result = exportRulesetPolicy(deps.dshHome, deps.store, deps.logger, { onlyChecked });
    return { status: 200, payload: { id, saved: true, exported: true, export: result } };
  } catch (error) {
    return {
      status: 200,
      payload: { id, saved: true, exported: false, exportError: error instanceof Error ? error.message : String(error) },
    };
  }
}
