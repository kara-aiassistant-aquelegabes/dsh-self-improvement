/**
 * Settings form metadata for the self-improvement plugin.
 *
 * The settings page is a custom block: it renders its own controls from the
 * summary route and writes patches through the settings service. Every
 * volatile path of the Host Config schema still gets a descriptor here, with
 * `hidden: true`, so bounds, defaults and labels stay provably in parity with
 * `src/config.ts`. Bounds and boolean defaults below are copied from the
 * schema and checked mechanically against it; change both together.
 *
 * @module dsh-self-improvement/client/fields
 */

/** One settings field descriptor. */
export interface FieldDefinition {
  key: string;
  path: string[];
  kind: string;
  unit: string | null;
  min?: number;
  max?: number;
  step?: number;
  category: string;
  defaultValue?: boolean;
  hidden: boolean;
}

/** One settings tab descriptor, mirroring the customBlock tabs. */
export interface TabDefinition {
  value: string;
  labelKey: string;
  id: string;
  panelId: string;
}

/** Settings tabs in display order, matching the custom settings page. */
export const TABS: TabDefinition[] = [
  { value: 'general', labelKey: 'tabGeneral', id: 'self-improvement-settings-tab-general', panelId: 'self-improvement-settings-panel-general' },
  { value: 'memory', labelKey: 'tabMemory', id: 'self-improvement-settings-tab-memory', panelId: 'self-improvement-settings-panel-memory' },
  { value: 'journal', labelKey: 'tabJournal', id: 'self-improvement-settings-tab-journal', panelId: 'self-improvement-settings-panel-journal' },
  { value: 'review', labelKey: 'tabReview', id: 'self-improvement-settings-tab-review', panelId: 'self-improvement-settings-panel-review' },
  { value: 'rules', labelKey: 'tabRules', id: 'self-improvement-settings-tab-rules', panelId: 'self-improvement-settings-panel-rules' },
];

/** Every volatile schema field, in settings-page order. */
export const FIELDS: FieldDefinition[] = [
  // General: content language, decision mode, capture and investigation.
  { key: 'fieldLanguage', path: ['language'], kind: 'text', unit: null, category: 'general', hidden: true },
  { key: 'fieldPromotionMode', path: ['promotion', 'mode'], kind: 'select', unit: null, category: 'general', hidden: true },
  { key: 'fieldCaptureEnabled', path: ['capture', 'enabled'], kind: 'boolean', unit: null, category: 'general', defaultValue: true, hidden: true },
  { key: 'fieldCaptureNudge', path: ['capture', 'nudge'], kind: 'boolean', unit: null, category: 'general', defaultValue: true, hidden: true },
  { key: 'fieldCaptureSkipPresets', path: ['capture', 'skipPresets'], kind: 'text', unit: null, category: 'general', hidden: true },
  { key: 'fieldCaptureMaxPerTurn', path: ['capture', 'maxPerTurn'], kind: 'number', unit: null, min: 0, max: 5, step: 1, category: 'general', hidden: true },
  { key: 'fieldCaptureMaxPerSession', path: ['capture', 'maxPerSession'], kind: 'number', unit: null, min: 0, max: 50, step: 1, category: 'general', hidden: true },
  { key: 'fieldCaptureCooldownTurns', path: ['capture', 'cooldownTurns'], kind: 'number', unit: null, min: 0, max: 50, step: 1, category: 'general', hidden: true },
  { key: 'fieldCaptureIgnoreTools', path: ['capture', 'ignoreTools'], kind: 'text', unit: null, category: 'general', hidden: true },
  { key: 'fieldCaptureSkipAgentInstructions', path: ['capture', 'skipAgentInstructions'], kind: 'boolean', unit: null, category: 'general', defaultValue: true, hidden: true },
  { key: 'fieldCaptureRepeatThreshold', path: ['capture', 'repeatThreshold'], kind: 'number', unit: null, min: 2, max: 10, step: 1, category: 'general', hidden: true },
  { key: 'fieldCapturePatternsCorrection', path: ['capture', 'patterns', 'correction'], kind: 'text', unit: null, category: 'general', hidden: true },
  { key: 'fieldCapturePatternsCapability', path: ['capture', 'patterns', 'capability'], kind: 'text', unit: null, category: 'general', hidden: true },
  { key: 'fieldInvestigateEnabled', path: ['investigate', 'enabled'], kind: 'boolean', unit: null, category: 'general', defaultValue: false, hidden: true },
  { key: 'fieldInvestigateThreshold', path: ['investigate', 'threshold'], kind: 'number', unit: null, min: 2, max: 20, step: 1, category: 'general', hidden: true },
  { key: 'fieldInvestigateMaxPerSession', path: ['investigate', 'maxPerSession'], kind: 'number', unit: null, min: 0, max: 10, step: 1, category: 'general', hidden: true },
  { key: 'fieldInvestigateTimeoutMs', path: ['investigate', 'timeoutMs'], kind: 'number', unit: null, min: 10000, max: 600000, step: 1, category: 'general', hidden: true },
  { key: 'fieldInvestigateProvider', path: ['investigate', 'provider'], kind: 'text', unit: null, category: 'general', hidden: true },
  { key: 'fieldInvestigateModel', path: ['investigate', 'model'], kind: 'text', unit: null, category: 'general', hidden: true },
  { key: 'fieldPanelRefreshSeconds', path: ['panel', 'refreshSeconds'], kind: 'number', unit: null, min: 5, max: 600, step: 1, category: 'general', hidden: true },
  // Memory: recall, consolidation and path-scoped injection.
  { key: 'fieldRecallEnabled', path: ['recall', 'enabled'], kind: 'boolean', unit: null, category: 'memory', defaultValue: true, hidden: true },
  { key: 'fieldRecallMaxItems', path: ['recall', 'maxItems'], kind: 'number', unit: null, min: 1, max: 5, step: 1, category: 'memory', hidden: true },
  { key: 'fieldRecallMaxChars', path: ['recall', 'maxChars'], kind: 'number', unit: null, min: 200, max: 2000, step: 1, category: 'memory', hidden: true },
  { key: 'fieldRecallMinScore', path: ['recall', 'minScore'], kind: 'number', unit: null, min: 0, max: 1, step: 0.01, category: 'memory', hidden: true },
  { key: 'fieldRecallSkipPromoted', path: ['recall', 'skipPromoted'], kind: 'boolean', unit: null, category: 'memory', defaultValue: true, hidden: true },
  { key: 'fieldRecallMaxSessionChars', path: ['recall', 'maxSessionChars'], kind: 'number', unit: null, min: 1000, max: 20000, step: 1, category: 'memory', hidden: true },
  { key: 'fieldConsolidateThreshold', path: ['consolidate', 'threshold'], kind: 'number', unit: null, min: 0.3, max: 0.95, step: 0.01, category: 'memory', hidden: true },
  { key: 'fieldConsolidateMaxClusters', path: ['consolidate', 'maxClusters'], kind: 'number', unit: null, min: 1, max: 50, step: 1, category: 'memory', hidden: true },
  { key: 'fieldScopedEnabled', path: ['scoped', 'enabled'], kind: 'boolean', unit: null, category: 'memory', defaultValue: true, hidden: true },
  { key: 'fieldScopedMaxRules', path: ['scoped', 'maxRules'], kind: 'number', unit: null, min: 1, max: 5, step: 1, category: 'memory', hidden: true },
  { key: 'fieldScopedMaxChars', path: ['scoped', 'maxChars'], kind: 'number', unit: null, min: 200, max: 3000, step: 1, category: 'memory', hidden: true },
  // Journal: automatic session journaling scalars.
  { key: 'fieldJournalEnabled', path: ['journal', 'enabled'], kind: 'boolean', unit: null, category: 'journal', defaultValue: true, hidden: true },
  { key: 'fieldJournalIdleMinutes', path: ['journal', 'idleMinutes'], kind: 'number', unit: null, min: 1, max: 1440, step: 1, category: 'journal', hidden: true },
  { key: 'fieldJournalMaxParagraphs', path: ['journal', 'maxParagraphs'], kind: 'number', unit: null, min: 1, max: 7, step: 1, category: 'journal', hidden: true },
  { key: 'fieldJournalConsolidateEvery', path: ['journal', 'consolidateEvery'], kind: 'number', unit: null, min: 0, max: 100, step: 1, category: 'journal', hidden: true },
  // Review: accepted-rule review cadence.
  { key: 'fieldReviewEnabled', path: ['review', 'enabled'], kind: 'boolean', unit: null, category: 'review', defaultValue: true, hidden: true },
  { key: 'fieldReviewMaxPerRun', path: ['review', 'maxPerRun'], kind: 'number', unit: null, min: 1, max: 20, step: 1, category: 'review', hidden: true },
  { key: 'fieldReviewIncludeSkill', path: ['review', 'includeSkill'], kind: 'boolean', unit: null, category: 'review', defaultValue: true, hidden: true },
  { key: 'fieldReviewAutoApply', path: ['review', 'autoApply'], kind: 'boolean', unit: null, category: 'review', defaultValue: true, hidden: true },
  { key: 'fieldReviewStaleDays', path: ['review', 'staleDays'], kind: 'number', unit: null, min: 1, max: 365, step: 1, category: 'review', hidden: true },
  { key: 'fieldReviewNotifyDue', path: ['review', 'notifyDue'], kind: 'boolean', unit: null, category: 'review', defaultValue: true, hidden: true },
  // Rules: the dsh-ruleset bridge.
  { key: 'fieldRulesetEnabled', path: ['ruleset', 'enabled'], kind: 'boolean', unit: null, category: 'rules', defaultValue: true, hidden: true },
  { key: 'fieldRulesetAutoExport', path: ['ruleset', 'autoExport'], kind: 'boolean', unit: null, category: 'rules', defaultValue: true, hidden: true },
  { key: 'fieldRulesetExportOnlyChecked', path: ['ruleset', 'exportOnlyChecked'], kind: 'boolean', unit: null, category: 'rules', defaultValue: true, hidden: true },
  { key: 'fieldRulesetRemindAfterChange', path: ['ruleset', 'remindAfterChange'], kind: 'boolean', unit: null, category: 'rules', defaultValue: true, hidden: true },
  { key: 'fieldRulesetAuditWindowHours', path: ['ruleset', 'auditWindowHours'], kind: 'number', unit: null, min: 1, max: 8760, step: 1, category: 'rules', hidden: true },
];
