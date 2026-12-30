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

export type {
  PanelAwaitingProps,
  PanelDeps,
  PanelEntriesProps,
  PanelGet,
  PanelJournalProps,
  PanelJudgeProps,
  PanelLoad,
  PanelPromotionsProps,
  PanelReviewProps,
  PanelRulesetProps,
  PanelSend,
  PanelSetter,
  PanelSharedDeps,
  SettingsPanelsDeps,
  SettingsPanelsProps,
} from './panel-types.js';
export type { PanelFilter, LearningRow, EntryDraft, EntryListPayload, PanelStats, SummaryConfig, SummaryState, JudgeModel, JudgeFast, JudgeEscalation, JudgeAuto, JudgePrivacy, JudgeConfig, JudgeProvider, JudgeState, JudgeRunResult, JudgeSavePayload, ProbeState, JournalSummary, JournalIndicator, JournalCategory, JournalIndicatorAnswer, JournalCategoryEntry, JournalEntryPayload, JournalListPayload, JournalConfigPayload, JournalTimerPhase, JournalTimerState } from './payload-types.js';
export type { ReviewItem, ReviewState, ReviewRunState, ClusterEntry, Cluster, ConsolidateConflict, ConsolidateState, RulesetCandidate, RulesetExportPayload, RulesetRow, RulesetReport, RulesetState, ApiErrorPayload, RecallSettings, CaptureSettings, ScopedSettings, ConsolidateSettings, ReviewSettings, PromotionSettings, AutoResolveSettings, JudgeSettings, RulesetSettings, JournalSettings, SettingsConfig, SettingsSectionName, SettingsSummary, SettingsSavePayload } from './state-types.js';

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
  IconRefreshOutlineRegular: React.ComponentType<PrimitiveComponents.IconProps>;
  IconSettingsOutlineRegular: React.ComponentType<PrimitiveComponents.IconProps>;
  IconClockOutlineRegular: React.ComponentType<PrimitiveComponents.IconProps>;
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

/** Composer dock slot registration options. */
export interface ComposerDockSlotOptions {
  name: 'conversation.composer.dock';
  id: string;
  order: number;
  locale: string;
}

/** Slot registration options used by the plugin client. */
export type SlotRegistrationOptions =
  | SidebarSlotOptions
  | BundleConfigSlotOptions
  | MainSlotOptions
  | ComposerDockSlotOptions;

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
