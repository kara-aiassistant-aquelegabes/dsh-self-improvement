/**
 * Panel and judge payload types: rows, drafts and judge state read from the host routes.
 */

import type * as React from 'react';

export interface PanelFilter {
  q: string;
  type: string;
  memory: string;
  status: string;
  judgement: string;
  state: string;
  verdict: string;
  due: boolean;
}

/** One learning row returned by the entries routes. */
export interface LearningRow {
  id: string;
  type?: string;
  state?: string;
  status?: string;
  summary?: string;
  pattern?: string;
  area?: string;
  memory?: string;
  count?: number;
  last?: string;
  judgement?: string;
  confidence?: number | string;
  decidedBy?: string;
  file?: string;
  scope?: string;
  source?: string;
  judged?: string;
  judge?: string;
  judgeReason?: string;
  tags?: string[];
  details?: string;
  action?: string;
  resolution?: string;
  quote?: string;
  session?: string;
  priority?: string;
  target?: string;
  verdict?: string;
  [key: string]: unknown;
}

/** Editable draft of one opened learning row. */
export interface EntryDraft {
  status?: string;
  priority?: string;
  memory?: string;
  tags?: string[];
  summary?: string;
  details?: string;
  action?: string;
  resolution?: string;
  quote?: string;
  session?: string;
}

/** Entries list payload returned by the host routes. */
export interface EntryListPayload {
  entries?: LearningRow[];
  total?: number;
}

/** Statistics block of the summary payload. */
export interface PanelStats {
  dir?: string;
  entriesTotal?: number;
  total?: number;
  byStatus?: {
    pending?: number;
    approved?: number;
    [key: string]: number | undefined;
  };
  promotions?: {
    total?: number;
    due?: number;
    byVerdict?: Record<string, number>;
  };
  [key: string]: unknown;
}

/** Configuration block of the summary payload. */
export interface SummaryConfig {
  promotion?: { mode?: string };
  judge?: { maxEntriesPerRun?: number };
  review?: { maxPerRun?: number };
  journal?: Record<string, unknown>;
  language?: string;
  languages?: string[];
  dataDir?: string;
  [key: string]: unknown;
}

/** Summary payload of the host routes. */
export interface SummaryState {
  config?: SummaryConfig;
  stats?: PanelStats;
  approved?: Array<{ id: string }>;
  awaiting?: number;
  journal?: JournalSummary;
  version?: string;
  [key: string]: unknown;
}

/** Journal counters and consolidation state in the summary payload. */
export interface JournalSummary {
  enabled?: boolean;
  total?: number;
  unconsolidated?: number;
  consolidateEvery?: number;
  lastConsolidationAt?: string | null;
  lastError?: string | null;
}

/** One configured journal indicator. */
export interface JournalIndicator {
  id: string;
  question: string;
}

/** One configured journal category. */
export interface JournalCategory {
  id?: string;
  name: string;
  description?: string;
  indicators: JournalIndicator[];
}

/** One indicator answer stored with a journal entry. */
export interface JournalIndicatorAnswer {
  id: string;
  question: string;
  answer: string;
}

/** One category section stored with a journal entry. */
export interface JournalCategoryEntry {
  id: string;
  name: string;
  paragraphs: string[];
  indicators: JournalIndicatorAnswer[];
}

/** One journal entry returned by the journal list route. */
export interface JournalEntryPayload {
  id: string;
  title: string;
  slug: string;
  createdAt: string;
  session: string;
  cwd?: string;
  turns?: { first?: number; last?: number };
  status: string;
  transcriptTruncated?: boolean;
  categories: JournalCategoryEntry[];
  consolidation?: { id: string; at: string } | null;
  model?: string;
  skipReason?: string;
}

/** Paginated journal list payload. */
export interface JournalListPayload {
  total?: number;
  entries?: JournalEntryPayload[];
}

/** Journal configuration payload. */
export interface JournalConfigPayload {
  categories?: JournalCategory[];
  defaults?: JournalCategory[];
  suggestions?: JournalCategory[];
  source?: string;
  problem?: string | null;
}

/** Lifecycle phase of one session's journal timer. */
export type JournalTimerPhase = 'idle' | 'scheduled' | 'running' | 'retrying' | 'failed';

/** Per-session journal timer state returned by the timer route. */
export interface JournalTimerState {
  enabled: boolean;
  phase: JournalTimerPhase;
  idleMinutes: number;
  dueAt?: number;
  remainingMs?: number;
  attempts?: number;
  lastError?: string;
}

/** One judge model reference. */
export interface JudgeModel {
  provider: string;
  id: string;
}

/** Fast judge configuration. */
export interface JudgeFast {
  enabled?: boolean;
  kind?: string;
  baseURL?: string;
  path?: string;
  model?: string;
  apiKeyEnv?: string;
  credential?: string;
  authHeader?: string;
  authScheme?: string;
}

/** Escalation thresholds of the judge. */
export interface JudgeEscalation {
  escalateBelow?: number;
  applyAbove?: number;
}

/** Automatic judge configuration. */
export interface JudgeAuto {
  enabled?: boolean;
  maxPerHour?: number;
}

/** Privacy markers of the judge. */
export interface JudgePrivacy {
  markers?: string[];
}

/** Judge configuration edited by the panel. */
export interface JudgeConfig {
  models?: JudgeModel[];
  prompt?: string | null;
  fast?: JudgeFast;
  escalation?: JudgeEscalation;
  auto?: JudgeAuto;
  privacy?: JudgePrivacy;
  [key: string]: unknown;
}

/** One provider in the judge payload. */
export interface JudgeProvider {
  id: string;
  name?: string;
  models?: Array<{ id: string; name?: string }>;
  problem?: string;
}

/** Judge payload returned by the host routes. */
export interface JudgeState {
  config?: JudgeConfig;
  resolved?: {
    models?: JudgeModel[];
    source?: string;
  };
  limits?: { maxEntriesPerRun?: number };
  providers?: JudgeProvider[];
  running?: boolean;
  lastResult?: JudgeRunResult;
  log?: Array<{ stage?: string; result?: string }>;
  defaultModel?: { provider: string; model: string };
  defaultPrompt?: string;
  [key: string]: unknown;
}

/** Outcome of one judge run. */
export interface JudgeRunResult {
  judging?: boolean;
  started?: boolean;
  ok?: boolean;
  problem?: string;
  judged?: Array<{ id: string; verdict: string; applied?: boolean }>;
  skipped?: Array<{ id: string }>;
  errors?: Array<{ id: string; problem?: unknown }>;
  [key: string]: unknown;
}

/** Judge save payload returned by the judge route. */
export interface JudgeSavePayload {
  config?: JudgeConfig;
  [key: string]: unknown;
}

/** Fast judge probe payload. */
export interface ProbeState {
  pending?: boolean;
  ok?: boolean;
  problem?: string;
  model?: string;
  latencyMs?: number;
  status?: string | number;
  auth?: { source?: string };
  [key: string]: unknown;
}

/** One item of the review payload. */
