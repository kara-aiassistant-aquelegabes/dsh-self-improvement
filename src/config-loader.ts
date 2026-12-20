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

/** Narrow an unknown value to a record, or fail naming the key. */
function recordOf(value: unknown, where: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`config.json: ${where} must be an object`);
  }
  return value as Record<string, unknown>;
}

/** Read one positive integer field, or fail naming the key. */
function positiveInt(record: Record<string, unknown>, key: string, where: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new Error(`config.json: ${where}.${key} must be a positive integer`);
  }
  return value;
}

/** Validate the parsed config.json content into the typed limits shape. */
export function validateInternalLimits(raw: unknown): InternalLimits {
  const root = recordOf(raw, 'root');
  const sessions = recordOf(root.sessions, 'sessions');
  const liveConfig = recordOf(root.liveConfig, 'liveConfig');
  const investigations = recordOf(root.investigations, 'investigations');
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
    backups: Object.freeze({
      agentsKept: positiveInt(backups, 'agentsKept', 'backups'),
      rulesetPolicyKept: positiveInt(backups, 'rulesetPolicyKept', 'backups'),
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
function loadInternalLimits(): InternalLimits {
  const url = new URL('../config.json', import.meta.url);
  const text = fs.readFileSync(url, 'utf8');
  return validateInternalLimits(JSON.parse(text) as unknown);
}

/** Immutable internal limits for the whole plugin. */
export const LIMITS: InternalLimits = loadInternalLimits();
