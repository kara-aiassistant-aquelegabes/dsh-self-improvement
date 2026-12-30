/**
 * Typed loader for config.json.
 *
 * config.json holds immutable internal limits that users do not manage at
 * runtime: session tracking bounds, live-config cache TTL, investigation
 * record keeping, backup retention and the route body cap. The file is read
 * once, validated, and frozen so a bad edit fails at import instead of
 * surfacing halfway through a request. User-managed settings stay in the
 * Host Config schema in config.ts; this module is the only reader of
 * config.json.
 *
 * @module dsh-self-improvement/config-loader
 */
import fs from 'node:fs';
/** Narrow an unknown value to a record, or fail naming the key. */
function recordOf(value, where) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`config.json: ${where} must be an object`);
    }
    return value;
}
/** Read one positive integer field, or fail naming the key. */
function positiveInt(record, key, where) {
    const value = record[key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
        throw new Error(`config.json: ${where}.${key} must be a positive integer`);
    }
    return value;
}
/** Validate the parsed config.json content into the typed limits shape. */
export function validateInternalLimits(raw) {
    const root = recordOf(raw, 'root');
    const sessions = recordOf(root.sessions, 'sessions');
    const liveConfig = recordOf(root.liveConfig, 'liveConfig');
    const investigations = recordOf(root.investigations, 'investigations');
    const journal = recordOf(root.journal, 'journal');
    const backups = recordOf(root.backups, 'backups');
    const route = recordOf(root.route, 'route');
    return Object.freeze({
        sessions: Object.freeze({
            maxTracked: positiveInt(sessions, 'maxTracked', 'sessions'),
            maxInvestigatedPerSession: positiveInt(sessions, 'maxInvestigatedPerSession', 'sessions'),
            maxChildSessions: positiveInt(sessions, 'maxChildSessions', 'sessions'),
            maxTrackedCalls: positiveInt(sessions, 'maxTrackedCalls', 'sessions'),
        }),
        liveConfig: Object.freeze({
            ttlMs: positiveInt(liveConfig, 'ttlMs', 'liveConfig'),
        }),
        investigations: Object.freeze({
            maxRecords: positiveInt(investigations, 'maxRecords', 'investigations'),
            recentCalls: positiveInt(investigations, 'recentCalls', 'investigations'),
        }),
        journal: Object.freeze({
            maxTranscriptChars: positiveInt(journal, 'maxTranscriptChars', 'journal'),
            maxOutputTokens: positiveInt(journal, 'maxOutputTokens', 'journal'),
            timeoutMs: positiveInt(journal, 'timeoutMs', 'journal'),
            retryMinutes: positiveInt(journal, 'retryMinutes', 'journal'),
            maxAttempts: positiveInt(journal, 'maxAttempts', 'journal'),
            maxPendingSessions: positiveInt(journal, 'maxPendingSessions', 'journal'),
            maxConsolidationChars: positiveInt(journal, 'maxConsolidationChars', 'journal'),
            maxLearningsPerRun: positiveInt(journal, 'maxLearningsPerRun', 'journal'),
            maxRulesPerRun: positiveInt(journal, 'maxRulesPerRun', 'journal'),
            maxConsolidationRecords: positiveInt(journal, 'maxConsolidationRecords', 'journal'),
            maxCategories: positiveInt(journal, 'maxCategories', 'journal'),
            maxIndicators: positiveInt(journal, 'maxIndicators', 'journal'),
        }),
        backups: Object.freeze({
            agentsKept: positiveInt(backups, 'agentsKept', 'backups'),
            rulesetPolicyKept: positiveInt(backups, 'rulesetPolicyKept', 'backups'),
            journalKept: positiveInt(backups, 'journalKept', 'backups'),
        }),
        route: Object.freeze({
            maxBodyBytes: positiveInt(route, 'maxBodyBytes', 'route'),
        }),
    });
}
/**
 * Read and validate config.json next to the package root.
 *
 * The compiled module lives in dist/, so the package root is one level up;
 * running from src/ during development lands on the same file.
 */
function loadInternalLimits() {
    const url = new URL('../config.json', import.meta.url);
    const text = fs.readFileSync(url, 'utf8');
    return validateInternalLimits(JSON.parse(text));
}
/** Immutable internal limits for the whole plugin. */
export const LIMITS = loadInternalLimits();
