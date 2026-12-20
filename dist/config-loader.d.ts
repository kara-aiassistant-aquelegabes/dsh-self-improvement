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
/** Session tracking bounds kept in memory while the plugin is mounted. */
export interface SessionLimits {
    readonly maxTracked: number;
    readonly maxInvestigatedPerSession: number;
    readonly maxChildSessions: number;
    readonly maxTrackedCalls: number;
}
/** Live configuration cache behaviour. */
export interface LiveConfigLimits {
    readonly ttlMs: number;
}
/** Investigation record keeping. */
export interface InvestigationLimits {
    readonly maxRecords: number;
    readonly recentCalls: number;
}
/** Backup retention for files the plugin rewrites. */
export interface BackupLimits {
    readonly agentsKept: number;
    readonly rulesetPolicyKept: number;
}
/** HTTP route input bound. */
export interface RouteLimits {
    readonly maxBodyBytes: number;
}
/** Whole immutable configuration, as validated from config.json. */
export interface InternalLimits {
    readonly sessions: SessionLimits;
    readonly liveConfig: LiveConfigLimits;
    readonly investigations: InvestigationLimits;
    readonly backups: BackupLimits;
    readonly route: RouteLimits;
}
/** Validate the parsed config.json content into the typed limits shape. */
export declare function validateInternalLimits(raw: unknown): InternalLimits;
/** Immutable internal limits for the whole plugin. */
export declare const LIMITS: InternalLimits;
