# journal

<!-- agents-index:begin -->
## Index

### `capture-observer.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `recordOf` | 31-33 | `value: unknown` | Narrow an unknown value to a plain record. |
| `contentText` | 36-45 | `content: unknown` | Text blocks of a message content array. |
| `isHumanMessage` | 48-55 | `data: Record<string, unknown>` | Whether a `user/message` is a human prompt rather than synthetic context. |
| `pushEvent` | 58-65 | `sink: JournalEventSink, pending: PendingJournal, event: PendingJournalEvent` | Add one event to a pending buffer, with scrubbing and size limits. |
| `nameOfCall` | 68-74 | `pending: PendingJournal, callId: string` | Find the tool name remembered for a call id. |
| `observeJournalEvent` | 77-159 | `sink: JournalEventSink, sessionRaw: unknown, eventRaw: unknown` | Observe one session event. |

### `capture.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `defaultSetTimer` | 53-57 | `callback: () => void, delayMs: number` | Default timer that does not keep the process alive on its own. |
| `createJournalCapture` | 60-357 | `deps: JournalCaptureDeps` | Create the per-session journal capture and idle scheduler. |
| `createJournalCapture.enabled` | 79-81 | none | Whether journaling is enabled right now. |
| `createJournalCapture.idleMinutes` | 84-87 | none | Idle window in minutes from the current config. |
| `createJournalCapture.idleMs` | 90-92 | none | Idle delay in milliseconds from the current config. |
| `createJournalCapture.persist` | 95-101 | none | Persist every pending buffer, tolerating a lock or disk failure. |
| `createJournalCapture.cancelTimer` | 104-109 | `sessionId: string` | Cancel the timer for one session. |
| `createJournalCapture.dueOf` | 112-114 | `pending: PendingJournal` | Deadline of a pending buffer, honoring retry and postpone floors. |
| `createJournalCapture.schedule` | 117-130 | `sessionId: string, delayMs: number` | Schedule one session after a delay, replacing its previous timer. |
| `createJournalCapture.scheduleFromState` | 133-138 | `sessionId: string, startupDelayMs = 0` | Schedule from the session's current pending state. |
| `createJournalCapture.interrupt` | 141-144 | `sessionId: string` | Abort an in-flight generation and cancel the timer after new activity. |
| `createJournalCapture.pendingFor` | 147-167 | `session: Record<string, unknown>, sessionId: string` | Get or create the pending state for one session. |
| `createJournalCapture.runIdle` | 170-205 | `sessionId: string` | Run one idle journal attempt for a session. |
| `createJournalCapture.fire` | 208-223 | `sessionId: string` | Timer callback: check that the session really stayed idle, then run. |
| `createJournalCapture.start` | 226-238 | none | Load persisted buffers and schedule the ones that were waiting. |
| `createJournalCapture.dispose` | 254-262 | none | Stop timers and abort in-flight work, preserving pending buffers. |
| `createJournalCapture.latestError` | 265-274 | none | Most recent generation error among the buffered sessions. |
| `createJournalCapture.timerState` | 277-302 | `sessionId: string` | Snapshot of one session's timer, used by the composer route. |
| `createJournalCapture.postpone` | 305-314 | `sessionId: string` | Snooze one session by its idle window without shortening a later deadline. |
| `createJournalCapture.runNow` | 317-329 | `sessionId: string` | Run one pending session's journal immediately. |
| `createJournalCapture.cancel` | 332-341 | `sessionId: string` | Discard one session's pending buffer and abort its in-flight generation. |

### `config.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `baseIndicators` | 32-38 | none | The three indicators every default category answers. |
| `defaultCategories` | 111-113 | none | A deep copy of the default categories. |
| `defaultConfig` | 116-118 | none | The default config file shape. |
| `text` | 121-123 | `value: unknown` | Trimmed text of an unknown value. |
| `categoryId` | 126-129 | `raw: unknown, name: string` | Validate a category id, deriving one from the name when absent. |
| `validateIndicators` | 132-149 | `raw: unknown, where: string` | Validate one indicator list for a category. |
| `validateJournalConfig` | 157-186 | `input: unknown` | Validate and normalize a category list. |
| `readJournalConfig` | 189-199 | `dir: string` | Read and validate the journal configuration, falling back to defaults. |
| `writeJournalConfig` | 202-216 | `dir: string, input: unknown` | Write a validated journal configuration, keeping a backup of the previous one. |

### `consolidate.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorText` | 58-60 | `error: unknown` | First message of a thrown value. |
| `journalForPrompt` | 63-72 | `entry: JournalEntry` | Read-only view of one journal for the consolidation prompt. |
| `createJournalConsolidator` | 75-374 | `deps: JournalConsolidatorDeps` | Create the journal consolidator. |
| `createJournalConsolidator.privacy` | 83-93 | none | Privacy guard and markers from the judge working config. |
| `createJournalConsolidator.agentsExcerpt` | 96-107 | none | Deployment AGENTS.md excerpt for duplicate awareness. |
| `createJournalConsolidator.patterns` | 110-120 | none | Existing active patterns, bounded for the prompt. |
| `createJournalConsolidator.failRun` | 123-143 | `started: Date, journalIds: string[], error: string, model?: string` | Record one failed consolidation run without marking any journal. |
| `createJournalConsolidator.runBatch` | 146-330 | `batch: JournalEntry[]` | Run one batch of journals through the consolidation model. |
| `createJournalConsolidator.selectBatch` | 333-345 | `entries: JournalEntry[], threshold: number` | Pick the oldest journals up to the threshold and the prompt budget. |
| `createJournalConsolidator.maybeConsolidate` | 348-371 | none | Consolidate batches while at least `consolidateEvery` journals are waiting. |

### `events.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `registerJournalEvents` | 13-20 | `ctx: PluginContext, observe: (session: unknown, event: unknown) => void` | Register the `session/event` listener that feeds an observer. |

### `files.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 17-19 | `error: unknown` | Message of an unknown thrown value. |
| `writeAtomic` | 22-27 | `file: string, text: string` | Write text through a temp file in the same directory, then rename. |
| `backupFile` | 35-54 | `file: string, backupsDir: string, keep: number = LIMITS.backups.journalKept` | Keep a copy of a file before rewriting it, pruning to the newest `keep`. |
| `scrubValue` | 63-74 | `value: T, scrub: (text: string) => string` | Scrub every string in a JSON-shaped value, keeping the shape. |
| `isRecord` | 77-79 | `value: unknown` | Whether an unknown value is a plain record. |
| `readJson` | 82-90 | `file: string` | Read and parse a JSON file; return undefined when missing or unreadable. |

### `generate.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `formatTranscript` | 54-65 | `pending: PendingJournal` | Readable transcript of a pending buffer for the model prompt. |
| `errorText` | 68-70 | `error: unknown` | First line of a thrown value, or the generic failure. |
| `createJournalGenerator` | 73-188 | `deps: JournalGeneratorDeps` | Create the journal generator. |
| `createJournalGenerator.privacy` | 78-88 | none | Privacy markers and guard from the judge working config. |
| `createJournalGenerator.privacySkip` | 91-107 | `pending: PendingJournal, reason: string` | Idle result for a skipped private interaction. |
| `createJournalGenerator.generate` | 110-185 | `pending: PendingJournal, signal: AbortSignal` | Generate and store one journal entry. |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createJournalEngine` | 68-169 | `deps: JournalEngineDeps` | Create the journal engine for one mount. |
| `createJournalEngine.serial` | 101-108 | `fn: () => Promise<T>` | Run one journal-related model job after every job already queued. |
| `createJournalEngine.scheduleConsolidation` | 111-115 | none | Queue a consolidation pass after a successful journal write. |
| `createJournalEngine.summary` | 135-147 | none | Summary from the store and the last consolidation run. |

### `mount.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mountJournal` | 34-65 | `deps: MountJournalDeps` | Create the journal engine, wire its events and start recovery. |
| `mountJournal.modelOf` | 36-43 | none | First model selected for the judge, or the DSH default, for journaling calls. |

### `pending.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `emptyPending` | 23-25 | none | Empty pending file. |
| `asPending` | 28-35 | `value: unknown, key: string` | Validate one pending session record, returning undefined when malformed. |
| `readPending` | 38-48 | `dir: string` | Read the pending file, ignoring malformed session records. |
| `writePending` | 53-75 | `dir: string, input: Record<string, PendingJournal>, scrub?: (text: string) => string` | Write the pending map, keeping the newest `maxPendingSessions` sessions. |
| `clearPending` | 78-83 | `dir: string, sessionId: string, scrub?: (text: string) => string` | Remove one session from the pending file. |

### `prompt.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `categoriesForPrompt` | 101-112 | `categories: JournalCategory[]` | Format categories for the journal prompt. |
| `buildJournalUserMessage` | 115-133 | `input: { transcript: string; categories: JournalCategory[]; language: string; maxParagraphs: number; }` | Build the user message for one journaling call. |
| `parseJson` | 136-147 | `text: unknown` | Plain text of a JSON answer, extracted from fences or surrounding prose. |
| `text` | 150-152 | `value: unknown` | Trimmed string from an unknown value. |
| `parseJournalAnswer` | 157-221 | `raw: unknown, categories: JournalCategory[], maxParagraphs: number` | Validate one journal answer against the configured categories and limit. |
| `buildConsolidationUserMessage` | 224-248 | `input: { journals: unknown; patterns: unknown; agentsExcerpt: string; language: string; maxLearnings: number; maxRules: number; }` | Build the user message for one consolidation call. |
| `parseLearning` | 251-277 | `value: unknown` | Validate one consolidation learning, returning undefined when unusable. |
| `parseRule` | 280-290 | `value: unknown` | Validate one consolidation rule, returning undefined when unusable. |
| `parseConsolidationAnswer` | 296-337 | `raw: unknown, maxLearnings: number, maxRules: number` | Validate one consolidation answer. |

### `runs.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readConsolidationRuns` | 24-43 | `dir: string` | Read every valid run record, oldest first. |
| `nextConsolidationId` | 46-48 | `dir: string, now: Date = new Date()` | Allocate the next consolidation run id for the local day. |
| `appendConsolidationRun` | 51-65 | `dir: string, run: ConsolidationRun` | Append one run, pruning to the newest records. |

### `store.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asEntry` | 58-66 | `value: unknown` | Narrow unknown JSON into a journal entry, or undefined when malformed. |
| `asCategoryEntry` | 69-75 | `value: unknown` | A valid category snapshot? |
| `openJournalStore` | 78-221 | `options: OpenJournalStoreOptions` | Open the journal entry store. |
| `openJournalStore.ensure` | 86-88 | none | Create the journal directory when missing. |
| `openJournalStore.names` | 91-100 | none | Journal file names currently on disk. |
| `openJournalStore.readFile` | 103-116 | `name: string` | Parse one file; a malformed entry is logged and left out. |
| `openJournalStore.all` | 119-127 | none | Every valid journal, newest first. |
| `openJournalStore.nextJournalId` | 130-133 | `now: Date` | Allocate the next id for the day, from the ids already on disk. |
| `openJournalStore.list` | 136-141 | `listOptions: { limit?: number; offset?: number } = {}` | Paginate the journal list, newest first. |
| `openJournalStore.get` | 144-147 | `id: string` | Read one entry by id. |
| `openJournalStore.append` | 150-185 | `input: AppendJournalInput, now: Date = new Date()` | Append one journal entry, scrubbed and bounded, under the journal lock. |
| `openJournalStore.markConsolidated` | 188-209 | `ids: string[], ref: JournalConsolidationRef` | Mark entries consolidated, keeping a backup of each rewritten file. |
| `openJournalStore.stats` | 212-218 | none | Counters used by consolidation and the panel summary. |

### `tool.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `journalConfigTool` | 19-82 | `deps: { dataDir: string; language: string }` | Build the journal configuration tool definition. |

### `transcript.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `clip` | 11-14 | `value: unknown, max: number` | Clip one string to a maximum length. |
| `eventSize` | 17-19 | `event: PendingJournalEvent` | Approximate serialized size of one pending event. |
| `trimPending` | 22-39 | `pending: PendingJournal` | Keep the first human event and recent events within the transcript cap. |
<!-- agents-index:end -->
