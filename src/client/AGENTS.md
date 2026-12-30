# client

<!-- agents-index:begin -->
## Index

### `data.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `translate` | 18-30 | `dictionary: Record<string, string>, key: string, vars?: Record<string, string \| number>` | One dictionary lookup with `{name}` interpolation. |

### `entry.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `Icon` | 69-82 | none | Sidebar navigation icon of the panel. |
| `apply` | 93-145 | `ctx: ClientContext, config?: ClientConfig` | Register the dictionaries and the panel, settings and main slots. |

### `journal-timer-logic.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `nonNegative` | 20-22 | `value: unknown` | Return a finite non-negative number, or undefined. |
| `parseJournalTimerState` | 25-43 | `value: unknown` | Validate one Host timer payload, returning undefined when unusable. |
| `timerRemainingMs` | 46-48 | `state: JournalTimerState, fetchedAt: number, now: number` | Remaining milliseconds after the time elapsed since the snapshot was fetched. |
| `timerPollMs` | 51-55 | `state: JournalTimerState \| undefined` | Poll interval in milliseconds for the current timer phase. |
| `defaultClock` | 58-64 | `epochMs: number` | Default clock text for one epoch timestamp. |
| `countdownText` | 67-70 | `ms: number, t: Translate` | Localized compact countdown ("27 min", "45 s"). |
| `journalTimerView` | 73-106 | `state: JournalTimerState \| undefined, remainingMs: number, t: Translate, formatTime: (epochMs: number) => string = defaultClock` | Build the pill label, tooltip and action flags for one timer snapshot. |

### `journal-timer.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createJournalTimer` | 37-198 | `deps: JournalTimerDeps` | Build the composer journal timer component. |
| `createJournalTimer.JournalTimer` | 42-195 | `{ sessionId, t }: JournalTimerProps` | Render the composer journal timer pill and its action menu. |
| `createJournalTimer.JournalTimer.apply` | 56-59 | `session: string, state: JournalTimerState \| undefined` | Store the snapshot for the session that produced it. |
| `createJournalTimer.JournalTimer.refresh` | 74-98 | none | Fetch the current timer state for this session. |
| `createJournalTimer.JournalTimer.act` | 114-139 | `action: TimerAction` | Post one action and adopt the Host's returned state. |

### `logic.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `pageCount` | 16-18 | `total: number \| string, pageSize: number \| string` | Number of pages for a total under the given page size. |
| `clampPage` | 21-23 | `page: number \| string, total: number \| string, pageSize: number \| string` | Clamp a page number to the pages that exist. |
| `offsetFor` | 26-28 | `page: number \| string, pageSize: number \| string` | Row offset of a page under the given page size. |
| `entriesFilter` | 31-33 | `patch: Partial<PanelFilter> = {}` | Entries filter with a patch applied over the empty filter. |
| `promotionsFilter` | 36-38 | `patch: Partial<PanelFilter> = {}` | Promotions filter with a patch applied over the empty filter. |
| `isEntriesClean` | 41-43 | `filter: PanelFilter, tab: string` | Whether the entries table shows every row unfiltered. |
| `isPromotionsClean` | 46-48 | `filter: PanelFilter, tab: string` | Whether the promotions table shows every row unfiltered. |
| `isStatusActive` | 51-53 | `filter: PanelFilter, tab: string, status: string` | Whether one entry status is the only active filter. |
| `isDueActive` | 56-58 | `filter: PanelFilter, tab: string` | Whether the due-only filter is the only active promotions filter. |
| `isVerdictActive` | 61-63 | `filter: PanelFilter, tab: string, verdict: string` | Whether one verdict is the only active promotions filter. |
| `asRecord` | 72-74 | `value: unknown` | Narrow an unknown value to a record, or an empty record. |
| `suggestionOf` | 83-105 | `response: unknown` | Turn one `/api/dsh-ruleset/parse` response into the panel's suggestion state. |

### `open-plugin-settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `openPluginSettings` | 32-52 | `ctx: OpenPluginSettingsContext, packageName: string, options: OpenPluginSettingsOptions = {}` | Open the bundle settings page and scroll its root into view when it appears. |
| `scrollToSettings` | 55-68 | `documentRef: Document \| undefined, timeoutMs: number` | Poll for the settings root and scroll it into view once it exists. |
| `scrollToSettings.step` | 59-66 | none | Poll once for the settings root, scrolling it into view when found or retrying until the timeout. |

### `panel-entries.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `entriesFilters` | 17-53 | `deps: PanelSharedDeps, props: PanelEntriesProps` | Render the entries filter bar with a search box and type, memory, status and judge verdict selects. |
| `entriesPane` | 56-311 | `deps: PanelSharedDeps, props: PanelEntriesProps` | Render the entries table with expandable edit rows, pagination and the consolidate section. |
| `entriesPane.openRow` | 62-82 | `row: LearningRow` | Toggle one entry row open, seeding the edit draft from the row, or close it when already open. |
| `entriesPane.save` | 85-95 | `id: string` | Save the open entry draft, mark the row as saved, close the editor and reload the list. |
| `entriesPane.remove` | 98-107 | `id: string` | Delete the entry by id, close the editor and reload the list. |

### `panel-header.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `panelHeader` | 24-77 | `{ h, ui }: PanelHeaderDeps, props: PanelHeaderProps` | Render the panel header with its title, store line and icon-only actions. |

### `panel-journal.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `statusKey` | 24-28 | `status: string` | Locale key for one journal status value. |
| `createJournalPane` | 31-180 | `deps: PanelDeps` | Build the Journal pane component from injected host dependencies. |
| `createJournalPane.JournalPane` | 35-177 | `{ t, narrow, refreshKey }: PanelJournalProps` | Render the paginated journal list. |
| `createJournalPane.JournalPane.toggle` | 82-84 | `id: string` | Toggle one journal row open or closed. |

### `panel-judge.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runJudge` | 21-56 | `deps: PanelSharedDeps, props: PanelJudgeProps, ids?: string[]` | Start a judge run for the given entry ids (or the pending batch), then poll its state until it finishes and reload. |
| `judgeSection` | 59-392 | `deps: PanelSharedDeps, props: PanelJudgeProps` | Render the judge card with model and fast-stage settings, escalation thresholds, auto-judge and privacy controls. |
| `judgeSection.saveJudge` | 94-113 | none | Save the judge form (models, prompt and stage settings), adopt the saved config and reload. |
| `judgeSection.resetPrompt` | 116-124 | none | Reset the judge prompt to the default and adopt the returned config. |
| `judgeSection.testFast` | 127-135 | none | Probe the fast judge configuration and store the probe result for display. |
| `judgeSection.setJudgeModels` | 138-144 | `keys: string[]` | Replace the judge form models from the selected keys, capped at three, and mark the form unsaved. |
| `judgeSection.toggleDefaultModel` | 147-155 | `next: boolean` | Toggle between using the default model (no explicit models) and the first available provider model. |
| `judgeSection.patchFast` | 158-161 | `patch: Partial<JudgeFast>` | Merge a patch into the judge form fast-stage settings and mark the form unsaved. |
| `judgeSection.patchEscalation` | 164-167 | `patch: Partial<JudgeEscalation>` | Merge a patch into the judge form escalation thresholds and mark the form unsaved. |
| `judgeSection.patchAuto` | 170-173 | `patch: Partial<JudgeAuto>` | Merge a patch into the judge form auto-judge settings and mark the form unsaved. |
| `judgeSection.patchPrivacy` | 176-179 | `patch: Partial<JudgePrivacy>` | Merge a patch into the judge form privacy settings and mark the form unsaved. |

### `panel-promotions.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `promotionsFilters` | 15-48 | `deps: PanelSharedDeps, props: PanelPromotionsProps` | Render the promotions filter bar with search, state and verdict selects and the due-only switch. |
| `awaitingView` | 51-78 | `deps: PanelSharedDeps, props: PanelAwaitingProps` | Render the awaiting entries and promotions lists with buttons to their full filtered views. |
| `awaitingView.compact` | 57-67 | `row: LearningRow` | Render one awaiting row as a compact card with its summary, id and status. |
| `promotionsPane` | 81-207 | `deps: PanelSharedDeps, props: PanelPromotionsProps` | Render the promotions table with filters, the review section, decision buttons and pagination. |
| `promotionsPane.decide` | 86-93 | `id: string, decision: string, verdict?: string` | Send one promotion decision (approve, reject or verify with a verdict) and reload the list. |

### `panel-review.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `openReview` | 8-20 | `_deps: PanelSharedDeps, props: PanelReviewProps` | Open the review section and load its state, reporting any failure as a review error. |
| `openConsolidate` | 23-34 | `_deps: PanelSharedDeps, props: PanelReviewProps` | Open the consolidate section and load its clusters, reporting any failure as a consolidate error. |
| `reviewItem` | 37-131 | `deps: PanelSharedDeps, props: PanelReviewProps, item: ReviewItem, actOnReview: (item: ReviewItem, decision: string, extra?: Record<string, unknown>) => Promise<void>` | Render one review item card with its rule, checks and evidence plus keep, apply, retire and revise controls. |
| `reviewSection` | 134-247 | `deps: PanelSharedDeps, props: PanelReviewProps` | Render the review section listing applied rules due for review, with manual verdict controls or an agent run button. |
| `reviewSection.refreshReview` | 139-147 | none | Reload the review state and the summary together and return the fresh review state. |
| `reviewSection.actOnReview` | 150-164 | `item: ReviewItem, decision: string, extra: Record<string, unknown> = {}` | Send one review decision for an item (confirming a retirement first), then show a result message and refresh. |
| `reviewSection.runAgentReview` | 167-180 | none | Run an agent review in the selected mode, store its result and refresh the review list. |
| `consolidateSection` | 250-348 | `deps: PanelSharedDeps, props: PanelReviewProps` | Render the consolidate section with mergeable duplicate clusters and any conflicting entry pairs. |
| `consolidateSection.mergeCluster` | 255-271 | `cluster: Cluster` | Merge one cluster's non-canonical entries into its canonical entry after confirmation, then refresh. |

### `panel-ruleset.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `rulesetSection` | 17-313 | `deps: PanelSharedDeps, props: PanelRulesetProps` | Render the ruleset card with audit status counts, freshness, re-audit and export actions and per-rule details. |
| `rulesetSection.refreshRuleset` | 27-40 | none | Reload the ruleset state from the host, reporting any failure as a ruleset error. |
| `rulesetSection.auditRuleset` | 43-65 | none | Run one ruleset audit; resolves to the error text to show, or undefined on success. |
| `rulesetSection.reAuditRuleset` | 68-83 | none | Trigger a ruleset audit (with a 60 second timeout), then show the outcome and refresh the state. |
| `rulesetSection.exportRuleset` | 86-99 | none | Export the ruleset policy, show the returned instructions and refresh the state. |
| `rulesetSection.generateCheck` | 102-118 | `candidate: RulesetCandidate` | Ask the ruleset to parse one unchecked rule into a check suggestion. |
| `rulesetSection.saveCheck` | 121-136 | `candidate: RulesetCandidate, bind: Record<string, unknown>` | Save one generated check, export the policy, then re-audit and refresh coverage. |
| `rulesetSection.suggestionBlock` | 139-164 | `candidate: RulesetCandidate, active: RulesetSuggestion` | The suggestion block under one candidate: bind details, or why none was saved. |
| `rulesetSection.rulesetStatusLabel` | 172-181 | `value: string` | Return the localized label for a ruleset row status, falling back to the raw value. |
| `rulesetSection.statusColor` | 183-184 | `value: string` | Return the display color for a ruleset row status. |
| `rulesetSection.rowDetail` | 186-187 | `row: RulesetRow` | Return a row's detail text, translating the undeclared-predicate case for unknown rows. |

### `panel-shared.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `labelOf` | 41-46 | `t: Translate, prefix: string, value: unknown` | Localized label of a `prefix.value` key, falling back to the raw value. |
| `typeLabel` | 49-51 | `t: Translate, value: unknown` | Localized label for an entry type, falling back to the raw value. |
| `statusLabel` | 53-55 | `t: Translate, value: unknown` | Localized label for an entry or promotion status, falling back to the raw value. |
| `priorityLabel` | 57-59 | `t: Translate, value: unknown` | Localized label for an entry priority, falling back to the raw value. |
| `memoryLabel` | 61-63 | `t: Translate, value: unknown` | Localized label for a memory kind, falling back to the raw value. |
| `targetLabel` | 65-67 | `t: Translate, value: unknown` | Localized label for a promotion target, falling back to the raw value. |
| `verdictLabel` | 69-71 | `t: Translate, value: unknown` | Localized label for a review verdict, falling back to the raw value. |
| `judgementLabel` | 73-75 | `t: Translate, value: unknown` | Localized label for a judge verdict, falling back to the raw value. |
| `selectField` | 78-98 | `deps: PanelSharedDeps, label: string, value: string \| undefined, options: readonly SelectOption[], onChange: (value: string) => void, extra: { disabled?: boolean; portal?: boolean } = {}` | Searchable select wired with the shared placeholder and search strings. |
| `meter` | 101-121 | `deps: PanelSharedDeps, label: string, value: number \| undefined, options: MeterOptions = {}` | One clickable summary meter card. |
| `pagination` | 124-150 | `deps: PanelSharedDeps, props: PaginationProps` | Page counter plus previous/next controls and the page size select. |
| `searchBox` | 153-168 | `deps: PanelSharedDeps, props: SearchBoxProps` | Free text search input bound to the shared `q` filter. |
| `healthMeter` | 171-201 | `deps: PanelSharedDeps, props: HealthMeterProps` | Verdict counts of the promotions table as toggle pills. |
| `fieldRow` | 204-212 | `deps: PanelSharedDeps, label: string, control: React.ReactNode` | Labeled field wrapper used by the judge form rows. |
| `textInput` | 215-228 | `deps: PanelSharedDeps, value: string \| undefined, onChange: (value: string) => void, placeholder?: string` | Single-line text input bound to a string state field. |
| `numberInput` | 231-244 | `deps: PanelSharedDeps, value: number \| undefined, options: NumberInputOptions` | Number input bound to a numeric state field. |
| `modelKey` | 247-249 | `model: JudgeModel` | Return the `provider/id` key of one judge model. |
| `modelsFromKeys` | 252-257 | `keys: readonly string[]` | Split `provider/id` keys back into judge model objects. |
| `tabLabel` | 260-263 | `deps: PanelSharedDeps, label: string, count: number, active: boolean` | Render a tab label with its count pill, highlighted while the tab is active. |

### `panel.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createPanel` | 24-395 | `{ React, h, ui, SearchableSelect, SearchableMultiSelect }: PanelDeps` | Build the self-improvement panel component from its injected host dependencies. |
| `createPanel.Panel` | 31-392 | `{ t, refreshSeconds, openSettings }: PanelProps` | Render the self-improvement panel with its summary meters, tabs and entries, promotions and awaiting views. |
| `createPanel.Panel.update` | 91-91 | none | Sync the narrow layout flag from the current media query match. |
| `createPanel.Panel.send` | 185-194 | `path: string, body: unknown` | POST a JSON body to a panel endpoint and return the parsed payload, throwing on an error response. |
| `createPanel.Panel.get` | 197-202 | `path: string` | GET a JSON payload from a panel endpoint, throwing on an error response. |
| `createPanel.Panel.updateFilter` | 225-228 | `patch: Partial<PanelFilter>` | Merge a filter patch into the current filter and reset paging to the first page. |
| `createPanel.Panel.applyEntries` | 231-237 | `patch: Partial<PanelFilter> = {}` | Switch to the entries tab with a fresh filter built from the patch and no open row. |
| `createPanel.Panel.applyPromotions` | 240-246 | `patch: Partial<PanelFilter> = {}` | Switch to the promotions tab with a fresh filter built from the patch and no open row. |
| `createPanel.Panel.applyAwaiting` | 249-255 | none | Switch to the awaiting tab with the empty filter and no open row. |
| `createPanel.Panel.switchTab` | 258-268 | `next: string` | Switch to the named tab, applying that tab's default filter. |

### `searchable-multi-select.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `filterOptions` | 12-16 | `options: readonly SelectOption[], query: string` | Options whose label matches the query, diacritic-insensitively. |
| `normalize` | 19-24 | `value: unknown` | Normalize text for search by stripping diacritics and lowercasing. |
| `createSearchableMultiSelect` | 27-164 | `deps: SearchableMultiSelectDeps` | Build the searchable multi-select component from its injected atoms. |
| `createSearchableMultiSelect.SearchableMultiSelect` | 34-161 | `{ label, values, options, onChange, summary, placeholder, searchLabel, emptyMessage, clearLabel, disabled = false, }: SearchableMultiSelectProps` | Render the searchable multi-select field with its trigger, search input and checkbox options. |
| `createSearchableMultiSelect.SearchableMultiSelect.close` | 55-58 | none | Close the dropdown panel and clear the search query. |
| `createSearchableMultiSelect.SearchableMultiSelect.onPointerDown` | 63-67 | `event: PointerEvent` | Close the panel when a pointer press lands outside the field root. |
| `createSearchableMultiSelect.SearchableMultiSelect.onKeyDown` | 69-71 | `event: KeyboardEvent` | Close the panel when the Escape key is pressed. |
| `createSearchableMultiSelect.SearchableMultiSelect.toggle` | 82-87 | `optionValue: string` | Toggle one option value in the selection and report the new values. |

### `searchable-select.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `filterOptions` | 12-16 | `options: readonly SelectOption[], query: string` | Options whose label matches the query, diacritic-insensitively. |
| `normalize` | 19-24 | `value: unknown` | Normalize text for search by stripping diacritics and lowercasing. |
| `createSearchableSelect` | 27-113 | `deps: SearchableSelectDeps` | Build the searchable single-select component from its injected atoms. |
| `createSearchableSelect.SearchableSelect` | 34-110 | `{ label, value, options, onChange, placeholder, searchLabel, emptyMessage, clearLabel, disabled = false, portal = false, }: SearchableSelectProps` | Render the searchable single-select field with its label, trigger button and options menu. |
| `createSearchableSelect.SearchableSelect.close` | 57-60 | none | Close the options menu and clear the search query. |

### `settings-journal.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createJournalSettings` | 28-289 | `deps: SettingsDeps` | Build the journal settings component from injected dependencies. |
| `createJournalSettings.JournalSettingsPanel` | 33-286 | `props: JournalSettingsPanelProps` | Render the journal settings tab with scalar controls and the category editor. |
| `createJournalSettings.JournalSettingsPanel.patchCategory` | 63-66 | `index: number, patch: Partial<JournalCategory>` | Replace one category in the local draft and clear old messages. |
| `createJournalSettings.JournalSettingsPanel.patchIndicator` | 69-81 | `categoryIndex: number, indicatorIndex: number, question: string` | Replace one indicator question of a category in the local draft. |
| `createJournalSettings.JournalSettingsPanel.addCategory` | 84-90 | none | Append a blank category with one blank indicator row. |
| `createJournalSettings.JournalSettingsPanel.addSuggestions` | 93-105 | none | Append the suggested categories that are not already present. |
| `createJournalSettings.JournalSettingsPanel.saveCategories` | 108-127 | `body: Record<string, unknown>, savedMessage: string` | Save the local category draft through the journal config route. |

### `settings-panels.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `selectField` | 6-24 | `deps: SettingsPanelsDeps, label: string, value: string \| undefined, options: SelectOption[], onChange: (value: string) => void` | Render a searchable select field wired with the shared placeholder and search strings. |
| `switchRow` | 27-36 | `deps: SettingsPanelsDeps, label: string, checked: boolean, onChange: (value: boolean) => void` | Render a labeled switch row with its label text beside the switch control. |
| `numberRow` | 39-69 | `deps: SettingsPanelsDeps, label: string, value: number \| undefined, min: number, max: number, onChange: (value: number) => void, onCommit: (value: number) => void, step = 1` | Render a labeled number input that reports edits on change and commits on blur. |
| `card` | 72-80 | `deps: SettingsPanelsDeps, title: string, children: React.ReactNode[]` | Render a titled settings card containing the given child elements. |
| `generalPanel` | 83-115 | `deps: SettingsPanelsDeps, props: SettingsPanelsProps` | Render the general settings panel with language, promotion mode and store info cards. |
| `memoryPanel` | 118-189 | `deps: SettingsPanelsDeps, props: SettingsPanelsProps` | Render the memory settings panel with recall, capture, scoped rules and consolidation cards. |
| `reviewPanelContent` | 192-227 | `deps: SettingsPanelsDeps, props: SettingsPanelsProps` | Render the review settings panel with review, promotion and judge settings cards. |
| `rulesPanel` | 230-243 | `deps: SettingsPanelsDeps, props: SettingsPanelsProps` | Render the ruleset settings panel with its enable, auto-export and reminder switches. |

### `settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createSettings` | 29-223 | `{ React, h, ui, SearchableSelect }: SettingsDeps` | The plugin settings page in the Plugins panel. |
| `createSettings.PluginSettings` | 36-220 | `{ t }: SettingsProps` | Render the plugin settings page with its draft state, section tabs and save handling. |
| `createSettings.PluginSettings.persist` | 67-83 | `patch: Record<string, unknown>` | Persist a partial config patch to the settings endpoint and merge the saved config into the draft. |
| `createSettings.PluginSettings.setTop` | 86-89 | `key: string, value: unknown` | Set one top-level draft field and persist it immediately. |
| `createSettings.PluginSettings.setSection` | 92-95 | `key: string, value: unknown` | Replace one whole draft section and persist it immediately. |
| `createSettings.PluginSettings.section` | 98-104 | `key: Key` | Read one draft section object, or an empty object when the section is not set. |
| `createSettings.PluginSettings.toggle` | 107-109 | `key: SettingsSectionName, field: string, value: boolean` | Set one boolean field inside a draft section and persist the section. |
| `createSettings.PluginSettings.number` | 112-116 | `key: SettingsSectionName, field: string, value: number, commit = false` | Set one numeric field inside a draft section, persisting it only on commit. |
| `createSettings.PluginSettings.activePanel` | 189-195 | none | Return the settings panel element for the currently active tab. |

### `shared.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createShared` | 11-35 | `h: CreateElement` | Small helpers shared by the panel and the settings page. |
| `createShared.field` | 16-18 | `t: Translate, label: string, control: React.ReactNode` | Render a labeled field wrapper with the translated label above its control. |
| `createShared.textarea` | 21-32 | `value: string \| undefined, onChange: (value: string) => void, rows?: number` | Render a textarea bound to a string value, defaulting to an empty string and three rows. |
| `errorMessage` | 38-43 | `failure: unknown` | Message of a thrown value, falling back to its string form. |
| `errorName` | 46-51 | `failure: unknown` | Name of a thrown value, when it carries one. |
<!-- agents-index:end -->
