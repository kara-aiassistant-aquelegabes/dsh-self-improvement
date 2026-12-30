/**
 * Props and dependency types of the extracted panel and settings sections.
 *
 * The section renderers in panel-*.ts and settings-panels.ts receive one
 * typed props object from their composition root; the shapes live here so
 * the shared client types module stays under the file-size ceiling.
 */

import type * as React from 'react';
import type {
  ApiErrorPayload,
  AutoResolveSettings,
  CaptureSettings,
  ConsolidateSettings,
  ConsolidateState,
  CreateElement,
  EntryDraft,
  JournalSettings,
  JudgeConfig,
  JudgeRunResult,
  JudgeSettings,
  JudgeState,
  LearningRow,
  PanelFilter,
  ProbeState,
  PromotionSettings,
  ReactLike,
  RecallSettings,
  ReviewRunState,
  ReviewSettings,
  ReviewState,
  RulesetCandidate,
  RulesetSettings,
  RulesetState,
  ScopedSettings,
  SearchableMultiSelectProps,
  SearchableSelectProps,
  SelectOption,
  SettingsDeps,
  SettingsSectionName,
  SettingsSummary,
  SummaryConfig,
  SummaryState,
  Translate,
  UiBag,
} from './types.js';
import type { RulesetSuggestion } from './logic.js';

export type { RulesetSuggestion };

/** Dependencies of the panel factory. */
export interface PanelDeps {
  React: ReactLike;
  h: CreateElement;
  ui: UiBag;
  SearchableSelect: React.ComponentType<SearchableSelectProps>;
  SearchableMultiSelect: React.ComponentType<SearchableMultiSelectProps>;
}

/** Dependencies handed to every extracted panel section. */
export interface PanelSharedDeps extends PanelDeps {
  t: Translate;
}

/** State setter handed to an extracted panel section. */
export type PanelSetter<T> = React.Dispatch<React.SetStateAction<T>>;

/** POST helper owned by `Panel` and handed to the sections that write. */
export type PanelSend = <T = unknown>(path: string, body: unknown) => Promise<T>;

/** GET helper owned by `Panel` and handed to the sections that read. */
export type PanelGet = <T>(path: string) => Promise<T>;

/** Reload helper owned by `Panel` and handed to the sections that write. */
export type PanelLoad = () => Promise<void>;

/** Dependencies handed to every extracted settings tab panel. */
export interface SettingsPanelsDeps extends SettingsDeps {
  t: Translate;
}


/** Props of the entries section renderer. */
export interface PanelEntriesProps {
  entries: LearningRow[];
  filter: PanelFilter;
  narrow: boolean;
  page: number;
  pageSize: number;
  rowTotal: number;
  open: string | undefined;
  draft: EntryDraft | undefined;
  saved: string | undefined;
  judgeBusy: boolean;
  setPage: PanelSetter<number>;
  setPageSize: PanelSetter<number>;
  setOpen: PanelSetter<string | undefined>;
  setDraft: PanelSetter<EntryDraft | undefined>;
  setSaved: PanelSetter<string | undefined>;
  send: PanelSend;
  load: PanelLoad;
  setError: PanelSetter<string | undefined>;
  updateFilter: (patch: Partial<PanelFilter>) => void;
  openConsolidate: () => Promise<void>;
  runJudge: (ids?: string[]) => Promise<void>;
  consolidateSection: () => React.ReactNode;
}

/** Props of the promotions section renderer. */
export interface PanelPromotionsProps {
  promotions: LearningRow[];
  filter: PanelFilter;
  narrow: boolean;
  page: number;
  pageSize: number;
  rowTotal: number;
  agentMode: boolean;
  promotionsTotal: number;
  setPage: PanelSetter<number>;
  setPageSize: PanelSetter<number>;
  updateFilter: (patch: Partial<PanelFilter>) => void;
  send: PanelSend;
  load: PanelLoad;
  setError: PanelSetter<string | undefined>;
  openReview: () => Promise<void>;
  reviewSection: () => React.ReactNode;
}

/** Props of the awaiting section renderer. */
export interface PanelAwaitingProps {
  agentMode: boolean;
  awaitingCount: number;
  awaitingEntries: LearningRow[];
  awaitingPromotions: LearningRow[];
  applyEntries: (patch?: Partial<PanelFilter>) => void;
  applyPromotions: (patch?: Partial<PanelFilter>) => void;
}

/** Props of the judge section renderer and of its run handler. */
export interface PanelJudgeProps {
  judge: JudgeState | undefined;
  judgeForm: JudgeConfig | undefined;
  judgeOpen: boolean;
  promptOpen: boolean;
  judgeSaved: boolean;
  judgeBusy: boolean;
  probe: ProbeState | undefined;
  judgeResult: JudgeRunResult | undefined;
  summary: SummaryState | undefined;
  narrow: boolean;
  setJudgeOpen: PanelSetter<boolean>;
  setPromptOpen: PanelSetter<boolean>;
  setJudgeSaved: PanelSetter<boolean>;
  setJudgeForm: PanelSetter<JudgeConfig | undefined>;
  setProbe: PanelSetter<ProbeState | undefined>;
  setJudge: PanelSetter<JudgeState | undefined>;
  setJudgeBusy: PanelSetter<boolean>;
  setJudgeResult: PanelSetter<JudgeRunResult | undefined>;
  setError: PanelSetter<string | undefined>;
  send: PanelSend;
  get: PanelGet;
  load: PanelLoad;
}

/** Props of the review and consolidate section renderers. */
export interface PanelReviewProps {
  reviewOpen: boolean;
  review: ReviewState | undefined;
  reviewMode: string;
  reviewBusy: boolean;
  reviewRun: ReviewRunState | undefined;
  reviewMessage: string | undefined;
  reviewError: string | undefined;
  reviewEdits: Record<string, string>;
  reviewVerdicts: Record<string, string>;
  consolidateOpen: boolean;
  consolidate: ConsolidateState | undefined;
  consolidateBusy: boolean;
  consolidateError: string | undefined;
  consolidateMessage: string | undefined;
  narrow: boolean;
  summary: SummaryState | undefined;
  setReviewOpen: PanelSetter<boolean>;
  setReview: PanelSetter<ReviewState | undefined>;
  setReviewMode: PanelSetter<string>;
  setReviewBusy: PanelSetter<boolean>;
  setReviewRun: PanelSetter<ReviewRunState | undefined>;
  setReviewMessage: PanelSetter<string | undefined>;
  setReviewError: PanelSetter<string | undefined>;
  setReviewEdits: PanelSetter<Record<string, string>>;
  setReviewVerdicts: PanelSetter<Record<string, string>>;
  setConsolidateOpen: PanelSetter<boolean>;
  setConsolidate: PanelSetter<ConsolidateState | undefined>;
  setConsolidateBusy: PanelSetter<boolean>;
  setConsolidateError: PanelSetter<string | undefined>;
  setConsolidateMessage: PanelSetter<string | undefined>;
  setSummary: PanelSetter<SummaryState | undefined>;
  send: PanelSend;
  get: PanelGet;
  load: PanelLoad;
}

/** Props of the ruleset section renderer. */
export interface PanelRulesetProps {
  ruleset: RulesetState | undefined;
  rulesetOpen: boolean;
  rulesetBusy: boolean;
  rulesetMessage: string | undefined;
  rulesetError: string | undefined;
  narrow: boolean;
  candidates: RulesetCandidate[] | undefined;
  suggestion: { candidateId: string; suggestion: RulesetSuggestion } | undefined;
  checkBusy: boolean;
  setRuleset: PanelSetter<RulesetState | undefined>;
  setRulesetOpen: PanelSetter<boolean>;
  setRulesetBusy: PanelSetter<boolean>;
  setRulesetMessage: PanelSetter<string | undefined>;
  setRulesetError: PanelSetter<string | undefined>;
  setRulesetCandidates: PanelSetter<RulesetCandidate[] | undefined>;
  setRulesetSuggestion: PanelSetter<{ candidateId: string; suggestion: RulesetSuggestion } | undefined>;
  setRulesetCheckBusy: PanelSetter<boolean>;
  get: PanelGet;
  send: PanelSend;
}

/** Props of the journal pane. */
export interface PanelJournalProps {
  t: Translate;
  narrow: boolean;
  refreshSeconds?: number;
  refreshKey: number;
}

/** Props handed to every settings tab panel. */
export interface SettingsPanelsProps {
  language: string;
  languageOptions: SelectOption[];
  languageKnown: boolean;
  summary: SettingsSummary | undefined;
  promotion: PromotionSettings;
  recall: RecallSettings;
  capture: CaptureSettings;
  scoped: ScopedSettings;
  consolidate: ConsolidateSettings;
  review: ReviewSettings;
  autoResolve: AutoResolveSettings;
  judge: JudgeSettings;
  ruleset: RulesetSettings;
  journal: JournalSettings;
  toggle: (key: SettingsSectionName, field: string, value: boolean) => void;
  number: (key: SettingsSectionName, field: string, value: number, commit?: boolean) => void;
  setTop: (key: string, value: unknown) => void;
  setSection: (key: string, value: unknown) => void;
}
