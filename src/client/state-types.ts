/**
 * Review, ruleset and settings-section state types read from the host routes.
 */

import type {  } from './payload-types.js';

export interface ReviewItem {
  id: string;
  rule?: string;
  state?: string;
  pattern?: string;
  due?: boolean;
  private?: boolean;
  target?: string;
  path?: string;
  pathInferred?: boolean;
  check?: string | number;
  checks?: string[];
  entry?: {
    id: string;
    status: string;
    count: number | string;
    last: string;
  };
  [key: string]: unknown;
}

/** Review payload returned by the host routes. */
export interface ReviewState {
  items?: ReviewItem[];
  summary?: {
    total?: number;
    due?: number;
    duplicate?: number;
    missing?: number;
  };
  [key: string]: unknown;
}

/** Outcome of one agent review run. */
export interface ReviewRunState {
  note?: string;
  results?: Array<{
    id: string;
    decision?: string;
    confidence?: number;
    applied?: boolean;
    reason?: string;
    problem?: string;
  }>;
  [key: string]: unknown;
}

/** One entry of a consolidation cluster. */
export interface ClusterEntry {
  id: string;
  summary?: string;
  memory?: string;
  count?: number | string;
  similarity: number;
}

/** One consolidation cluster. */
export interface Cluster {
  id: string;
  canonical: ClusterEntry;
  items: ClusterEntry[];
  size?: number;
}

/** One consolidation conflict pair. */
export interface ConsolidateConflict {
  a: { id: string; action: string };
  b: { id: string; action: string };
}

/** Consolidation payload returned by the host routes. */
export interface ConsolidateState {
  clusters?: Cluster[];
  conflicts?: ConsolidateConflict[];
  [key: string]: unknown;
}

/** Ruleset export payload returned by the host routes. */
export interface RulesetExportPayload {
  instructions?: string;
  [key: string]: unknown;
}

/** One row of a ruleset audit report. */
export interface RulesetRow {
  id: string;
  title?: string;
  status: string;
  hits?: number;
  base?: number;
  detail?: string;
}

/** Ruleset audit report. */
export interface RulesetReport {
  at?: string;
  windowHours?: number;
  rows?: RulesetRow[];
  summary?: Record<string, number>;
  [key: string]: unknown;
}

/** Ruleset payload returned by the host routes. */
export interface RulesetState {
  enabled?: boolean;
  available?: boolean;
  stale?: boolean;
  sidecar?: boolean;
  coverage?: { applied: number; checked: number; unchecked: number };
  report?: RulesetReport;
  [key: string]: unknown;
}

/** One applied promotion that carries no ruleset check yet. */
export interface RulesetCandidate {
  id: string;
  pattern: string;
  summary: string;
  state: string;
}

/** Error block of a host route payload. */
export interface ApiErrorPayload {
  error?: { message?: string };
}

/** Recall section of the settings draft. */
export interface RecallSettings {
  enabled?: boolean;
  maxItems?: number;
}

/** Capture section of the settings draft. */
export interface CaptureSettings {
  enabled?: boolean;
  nudge?: boolean;
  skipAgentInstructions?: boolean;
  repeatThreshold?: number;
}

/** Scoped section of the settings draft. */
export interface ScopedSettings {
  enabled?: boolean;
  maxRules?: number;
  maxChars?: number;
}

/** Consolidate section of the settings draft. */
export interface ConsolidateSettings {
  threshold?: number;
  maxClusters?: number;
}

/** Review section of the settings draft. */
export interface ReviewSettings {
  enabled?: boolean;
  autoApply?: boolean;
  notifyDue?: boolean;
  maxPerRun?: number;
}

/** Promotion section of the settings draft. */
export interface PromotionSettings {
  mode?: string;
  autoApply?: boolean;
}

/** Auto-resolve section of the settings draft. */
export interface AutoResolveSettings {
  enabled?: boolean;
}

/** Judge section of the settings draft. */
export interface JudgeSettings {
  enabled?: boolean;
  maxEntriesPerRun?: number;
}

/** Ruleset section of the settings draft. */
export interface RulesetSettings {
  enabled?: boolean;
  autoExport?: boolean;
  exportOnlyChecked?: boolean;
  remindAfterChange?: boolean;
}

/** Journal section of the settings draft. */
export interface JournalSettings {
  enabled?: boolean;
  idleMinutes?: number;
  maxParagraphs?: number;
  consolidateEvery?: number;
}

/** Settings draft edited by the settings page. */
export interface SettingsConfig {
  language?: string;
  languages?: string[];
  dataDir?: string;
  recall?: RecallSettings;
  capture?: CaptureSettings;
  scoped?: ScopedSettings;
  consolidate?: ConsolidateSettings;
  review?: ReviewSettings;
  promotion?: PromotionSettings;
  autoResolve?: AutoResolveSettings;
  judge?: JudgeSettings;
  ruleset?: RulesetSettings;
  journal?: JournalSettings;
  [key: string]: unknown;
}

/** Section names of the settings draft. */
export type SettingsSectionName =
  | 'recall'
  | 'capture'
  | 'scoped'
  | 'consolidate'
  | 'review'
  | 'promotion'
  | 'autoResolve'
  | 'judge'
  | 'ruleset'
  | 'journal';

/** Summary payload of the settings routes. */
export interface SettingsSummary {
  config?: SettingsConfig;
  stats?: { dir?: string };
  version?: string;
  [key: string]: unknown;
}

/** Save payload returned by the settings route. */
export interface SettingsSavePayload extends ApiErrorPayload {
  config?: SettingsConfig;
  [key: string]: unknown;
}
