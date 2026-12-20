/**
 * Shared types of the plugin client half.
 *
 * The client is bundled into one lazy-CJS registration served by the DSH
 * module table. These interfaces model the client context, the React-like
 * surface the factories receive by injection, the native atom bag, and the
 * JSON payloads the panel and the settings page read from the host routes.
 */
/// <reference path="./primitives.d.ts" />
import type * as React from 'react';
import type * as PrimitiveComponents from '@deepseek-ai/dsh-client-ui-primitives/client';

/** Translation function bound to the plugin locale namespace. */
export type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** Locale dictionaries keyed by the exact DSH locale ids. */
export interface LocaleDictionaries {
  en: Record<string, string>;
  pt: Record<string, string>;
  es: Record<string, string>;
  zh: Record<string, string>;
}

/** The React surface the client factories use through injection. */
export type ReactLike = Pick<
  typeof React,
  'createElement' | 'useState' | 'useEffect' | 'useCallback' | 'useRef' | 'Fragment'
>;

/** `React.createElement`, aliased as `h` by the factories. */
export type CreateElement = typeof React.createElement;

/** Native UI atoms and React handed to the panel and settings factories. */
export interface UiBag {
  React: ReactLike;
  h: CreateElement;
  Button: React.ComponentType<PrimitiveComponents.ButtonProps>;
  Tooltip: React.ComponentType<PrimitiveComponents.TooltipProps>;
  SegmentedTabs: React.ComponentType<PrimitiveComponents.SegmentedTabsProps>;
  Switch: React.ComponentType<PrimitiveComponents.SwitchProps>;
  Checkbox: React.ComponentType<PrimitiveComponents.CheckboxProps>;
  Input: React.ComponentType<PrimitiveComponents.InputProps>;
  Menu: React.ComponentType<PrimitiveComponents.MenuProps>;
  IconSettingsOutlineRegular: React.ComponentType<PrimitiveComponents.IconProps>;
}

/** One option of a searchable select or multi-select. */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Props of the local searchable single-select component. */
export interface SearchableSelectProps {
  label: string;
  value?: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  placeholder: React.ReactNode;
  searchLabel: string;
  emptyMessage: string;
  clearLabel: string;
  disabled?: boolean;
  portal?: boolean;
}

/** Props of the local searchable multi-select component. */
export interface SearchableMultiSelectProps {
  label: string;
  values: readonly string[];
  options: readonly SelectOption[];
  onChange: (values: string[]) => void;
  summary: (selected: SelectOption[]) => string;
  placeholder: string;
  searchLabel: string;
  emptyMessage: string;
  clearLabel: string;
  disabled?: boolean;
}

/** Dependencies of the searchable single-select factory. */
export interface SearchableSelectDeps {
  React: ReactLike;
  Menu: React.ComponentType<PrimitiveComponents.MenuProps>;
  Button: React.ComponentType<PrimitiveComponents.ButtonProps>;
}

/** Dependencies of the searchable multi-select factory. */
export interface SearchableMultiSelectDeps {
  React: ReactLike;
  Input: React.ComponentType<PrimitiveComponents.InputProps>;
  Checkbox: React.ComponentType<PrimitiveComponents.CheckboxProps>;
  Button: React.ComponentType<PrimitiveComponents.ButtonProps>;
}

/** Dependencies of the panel factory. */
export interface PanelDeps {
  React: ReactLike;
  h: CreateElement;
  ui: UiBag;
  SearchableSelect: React.ComponentType<SearchableSelectProps>;
  SearchableMultiSelect: React.ComponentType<SearchableMultiSelectProps>;
}

/** Dependencies of the settings factory. */
export interface SettingsDeps {
  React: ReactLike;
  h: CreateElement;
  ui: UiBag;
  SearchableSelect: React.ComponentType<SearchableSelectProps>;
}

/** Options of one summary meter card. */
export interface MeterOptions {
  active?: boolean;
  onClick?: () => void;
}

/** Number input options forwarded to the native Input atom. */
export interface NumberInputOptions {
  min?: number;
  max?: number;
  step?: number;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
}

/** Props supplied to the sidebar panel itself. */
export interface PanelProps {
  t: Translate;
  refreshSeconds?: number;
  openSettings?: () => boolean;
}

/** Props supplied to the bundle settings section. */
export interface SettingsProps {
  t: Translate;
}

/** Props the `main` slot injects into the panel. */
export interface MainInjectedProps {
  refreshSeconds: number;
  openSettings: () => boolean;
}

/** Sidebar slot registration options. */
export interface SidebarSlotOptions {
  name: 'sidebar.panellist';
  id: string;
  order: number;
  locale: string;
  label: () => string;
}

/** Bundle settings slot registration options. */
export interface BundleConfigSlotOptions {
  name: 'plugins.bundle.config';
  key: string;
  locale: string;
}

/** Main slot registration options. */
export interface MainSlotOptions {
  name: 'main';
  key: string;
  locale: string;
  inject: () => MainInjectedProps;
}

/** Slot registration options used by the plugin client. */
export type SlotRegistrationOptions = SidebarSlotOptions | BundleConfigSlotOptions | MainSlotOptions;

/** Slot registry surface the client injects into. */
export interface SlotService {
  inject(name: string, callback: () => unknown): unknown;
  register<P extends object>(
    options: SlotRegistrationOptions,
    component: React.ComponentType<P>,
  ): () => void;
}

/** Locale service surface the client registers dictionaries with. */
export interface LocaleService {
  bind(namespace: string): Translate;
  register(namespace: string, dictionaries: LocaleDictionaries): () => void;
}

/** Raw client configuration handed to `apply` as its second argument. */
export interface ClientConfig {
  panel?: {
    refreshSeconds?: unknown;
  };
}

/** Client context: the narrow subset of Cordis the client touches. */
export interface ClientContext {
  effect(callback: () => (() => void) | void, label: string): unknown;
  locale: LocaleService;
  slots: SlotService;
  get?(name: string): unknown;
}

/** Registration object handed to the host module loader. */
export interface ModuleRegistration {
  id: string;
  factory: (require: (id: string) => unknown) => Record<string, unknown>;
}

/** Host module loader exposed on the browser window. */
export interface ModuleLoader {
  load(registration: ModuleRegistration): void;
}

declare global {
  interface Window {
    __ModuleLoader__: ModuleLoader;
  }
}

/** Filter state of the panel tables. */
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
  version?: string;
  [key: string]: unknown;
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
  report?: RulesetReport;
  [key: string]: unknown;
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
  | 'ruleset';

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
