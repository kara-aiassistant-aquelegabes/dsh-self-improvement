/**
 * Reading the dsh-ruleset audit report and policy freshness.
 *
 * Split from ruleset.ts: this half only reads files the ruleset owns;
 * the policy export half lives there.
 */
import fs from 'node:fs';
import path from 'node:path';
/** The `code` of a thrown filesystem error, when it carries one. */
function errorCode(error) {
    return error !== null && typeof error === 'object' && 'code' in error ? error.code : undefined;
}
/** Files the ruleset uses by default. */
export function rulesetPaths(dshHome) {
    const root = path.join(dshHome, 'workspace');
    return {
        policy: path.join(root, 'policy.yaml'),
        report: path.join(root, '.ruleset', 'report.json'),
    };
}
/**
 * Read the ruleset's last report.
 */
export function readRulesetReport(file) {
    try {
        const text = fs.readFileSync(file, 'utf8');
        const report = JSON.parse(text);
        if (report === null || typeof report !== 'object')
            return { available: false, path: file, reason: 'invalid' };
        // Boundary: the report is JSON written by dsh-ruleset, not by this plugin.
        return { available: true, path: file, report: report };
    }
    catch (error) {
        return { available: false, path: file, reason: errorCode(error) === 'ENOENT' ? 'not-found' : 'invalid' };
    }
}
/**
 * Whether the last audit is older than the policy it should reflect.
 */
export function rulesetFreshness(dshHome) {
    const { policy, report } = rulesetPaths(dshHome);
    let policyMtime = 0;
    let policyExists = false;
    try {
        policyMtime = fs.statSync(policy).mtimeMs;
        policyExists = true;
    }
    catch {
        policyExists = false;
    }
    const read = readRulesetReport(report);
    const reportAt = read.available ? String(read.report?.at ?? '') : '';
    const reportAtMs = Date.parse(reportAt);
    const sidecarPath = `${policy}.self-improvement.yaml`;
    let sidecarMtime = 0;
    try {
        sidecarMtime = fs.statSync(sidecarPath).mtimeMs;
    }
    catch {
        sidecarMtime = 0;
    }
    const sidecar = sidecarMtime > 0;
    const stale = policyExists &&
        (!Number.isFinite(reportAtMs) || policyMtime > reportAtMs || (sidecar && sidecarMtime > reportAtMs));
    return {
        policyMtime: policyMtime > 0 ? new Date(policyMtime).toISOString() : '',
        reportAt,
        stale,
        sidecar,
        policyExists,
    };
}
/** Summarize a ruleset report for the panel: header fields plus the first 100 rows. */
export function reportSummary(report) {
    const rows = Array.isArray(report?.rows) ? report.rows : [];
    return {
        at: report?.at ?? '',
        windowHours: report?.windowHours ?? null,
        source: report?.source ?? null,
        summary: report?.summary ?? {},
        rows: rows.slice(0, 100).map((row) => {
            const record = row !== null && typeof row === 'object' ? row : {};
            return {
                id: record.id,
                title: record.title,
                kind: record.kind,
                status: record.status,
                detail: record.detail,
                hits: record.hits,
                base: record.base,
                rate: record.rate,
                tier: record.tier,
                bindTypes: Array.isArray(record.bindTypes) ? record.bindTypes : [],
                samples: Array.isArray(record.samples) ? record.samples.slice(0, 2) : [],
            };
        }),
        total: rows.length,
    };
}
