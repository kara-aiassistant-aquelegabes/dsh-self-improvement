# src

<!-- agents-index:begin -->
## Index

### `agents-file.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 43-49 | `error: unknown` | The message of an unknown thrown value, as the original `error?.message ?? |
| `errorCode` | 52-58 | `error: unknown` | The `code` of an unknown thrown value (`ENOENT` and friends). |
| `agentsTargetOf` | 66-71 | `config: SweepConfigLike \| undefined \| null, dshHome: string` | The agents file a sweep writes, or `''` when automatic application is off. |
| `readOrEmpty` | 74-81 | `file: string` | Read a file as UTF-8 text, returning an empty string when it does not exist and rethrowing any other error. |
| `pruneBackups` | 86-103 | `target: string, logger?: LoggerLike` | Keep the newest backups of the agents file and drop the rest. |
| `backupFile` | 108-118 | `target: string, current: string, logger?: LoggerLike` | Keep the previous file beside the target. |
| `writeAtomic` | 126-131 | `target: string, next: string` | Replace the target through a temp file and a rename. |
| `insertRule` | 144-161 | `current: string, snippet: string` | Insert one rule under the learned-rules heading, or create the heading. |
| `insertUnderHeadingRaw` | 166-181 | `target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike` | Insert one rule in the learned-rules section and read it back. |
| `removeRuleRaw` | 187-202 | `target: string, rule: string, logger?: LoggerLike` | Remove one bullet from an agents file, with the same backup and atomic write the apply path uses. |
| `removeRule` | 205-211 | `target: string, rule: string, logger?: LoggerLike` | Remove one rule bullet from a file under its lock, reporting a missing line instead of treating it as success. |
| `replaceRuleRaw` | 216-233 | `target: string, oldRule: string, newRule: unknown, logger?: LoggerLike` | Replace the rule text of one bullet, keeping its indentation and provenance. |
| `insertUnderHeading` | 236-244 | `target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike` | Insert one rule under the learned-rules heading under the target's lock, skipping a rule already present. |
| `replaceRule` | 247-254 | `target: string, oldRule: string, newRule: unknown, logger?: LoggerLike` | Replace one rule bullet's text under the target's lock, keeping its indentation and provenance. |
| `flat` | 259-265 | `text: unknown` | Flatten text to the characters that carry meaning, for a presence check. |

### `config-loader.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `recordOf` | 75-80 | `value: unknown, where: string` | Narrow an unknown value to a record, or fail naming the key. |
| `positiveInt` | 83-89 | `record: Record<string, unknown>, key: string, where: string` | Read one positive integer field, or fail naming the key. |
| `validateInternalLimits` | 92-137 | `raw: unknown` | Validate the parsed config.json content into the typed limits shape. |
| `loadInternalLimits` | 145-149 | none | Read and validate config.json next to the package root. |

### `consolidate.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `searchable` | 72-74 | `row: EntryRow` | The searchable text of one entry row. |
| `similarity` | 79-89 | `a: EntryRow, b: EntryRow` | Token Jaccard with small boosts for the same area and scope. |
| `negated` | 92-94 | `value: string` | Whether a rule text reads as a prohibition. |
| `clusterEntries` | 99-223 | `store: StoreLike, config: Partial<ConfigShape> = {}, options: ClusterOptions = {}` | Group active entries. |
| `clusterEntries.find` | 117-131 | `index: number` | Return the root of a union-find set, compressing the path from index to that root. |
| `clusterEntries.union` | 133-137 | `a: number, b: number` | Merge the union-find sets containing a and b by pointing one root at the other. |
| `mergeCluster` | 228-230 | `store: StoreLike, canonical: string, ids: string[]` | Merge one cluster through the store (which takes the lock and keeps backups). |

### `detect.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asRecord` | 36-38 | `value: unknown` | Narrow an unknown payload to a record, or an empty record. |
| `textParts` | 41-49 | `content: unknown` | Text parts of a content block list, in order. |
| `compilePatterns` | 57-70 | `patterns: PatternLists \| undefined \| null` | Compile the configured regular expressions once per mount. |
| `classify` | 79-89 | `text: unknown, compiled: CompiledPatterns` | Classify one piece of user text. |
| `userText` | 100-105 | `data: unknown` | Plain text of a `user/message` payload. |
| `isFailure` | 113-119 | `data: unknown` | Whether a `tool/result` payload is a failure. |
| `failureText` | 128-148 | `data: unknown, limit = 600` | Short text of a tool result, for the error entry draft. |
| `nudgeText` | 160-170 | `signal: string, matched: string` | The message the agent sees when a signal went unlogged. |
| `noticeMessage` | 184-191 | `text: string, summary: string` | Build one message the plugin can hand to `agent.steer`. |
| `nudgeMessage` | 200-202 | `signal: string, matched: string` | The steering message the agent sees when a signal went unlogged. |
| `presetSkipped` | 214-217 | `list: readonly string[] \| undefined, preset: unknown` | Whether this session's agent preset is on the list that must stay quiet. |

### `host-helpers.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errText` | 16-18 | `error: unknown` | One-line message for an unknown thrown value. |
| `guard` | 27-45 | `store: import('./types.js').StoreLike, problem: () => unknown` | Wrap the store so a failed mount reports an actionable error instead of throwing inside a tool call with no context. |
| `compiler` | 53-71 | `section: ConfigShape['redact'] \| undefined` | Build the scrubber from configuration. |
| `compiledPatterns` | 88-97 | `capture: ConfigShape['capture'] \| undefined` | Return the cached compiled correction and capability patterns, recompiling only when the configured phrase lists change. |
| `resolveDshHome` | 101-105 | none | Resolve the DSH home directory from DSH_HOME, falling back to ~/.dsh under the user's home. |

### `ids.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `pad` | 13-13 | `n: number` | Pad a number to two digits. |
| `dayStamp` | 18-20 | `date: Date = new Date()` | Local calendar day as `YYYYMMDD`. |
| `nowIso` | 25-31 | `date: Date = new Date()` | ISO 8601 with the local offset, e.g. |
| `dateStamp` | 36-38 | `date: Date = new Date()` | ISO date (`YYYY-MM-DD`) for a local date. |
| `daysBetween` | 44-49 | `from: string, to: string` | Number of whole days between two `YYYY-MM-DD` stamps; `Infinity` when either side is unparseable, so a broken entry never counts as fresh evidence. |
| `dateAfter` | 54-56 | `days: number, from: Date = new Date()` | The date stamp `days` days from now, used for a review date. |
| `nextId` | 61-78 | `prefix: string, day: string, taken: Iterable<string>` | Allocate the next id for a prefix on a given day. |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `apply` | 69-400 | `ctx: PluginContext, applied?: unknown` | Mount the plugin: open the store, run maintenance, wire the judge, tools, session watch, prompt sections, routes and skills, and register teardown. |
| `apply.configOf` | 75-75 | none | Return the effective plugin configuration, reading live overrides over the applied fallback. |
| `apply.rulesetAutoExport` | 102-111 | none | Export the ruleset policy after an application, without failing the apply. |
| `apply.maintenancePass` | 120-130 | none | One maintenance pass, in its own try: closing aged entries and applying a promotion are optional features, and a failure in either must not keep the plugin from mounting. |
| `apply.llmOf` | 145-145 | none | The judge talks to two optional services: the model service for the text stage and the default-model selection for the default judge. |
| `apply.defaultModelOf` | 147-154 | none | Read the host's current default-model selection for the default judge, returning undefined when that service is unavailable. |
| `apply.resolveCredential` | 156-166 | `credentialName: string` | Resolve a named credential through the host credentials service, returning undefined when it is absent or malformed. |
| `apply.notify` | 181-181 | `sessionId: string \| undefined, text: string` | Forward one notice to the session watch for delivery to a session when it is known. |
| `apply.register` | 252-262 | none | Register the recall system-prompt section that injects relevant stored lessons into a turn. |
| `apply.registerScoped` | 277-283 | none | Register the scoped-rules system-prompt section that injects rules activated in the current session. |

### `investigate-prompt.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 74-80 | `error: unknown` | The message of an unknown thrown value, as the original `error?.message ?? |
| `text` | 83-85 | `value: unknown` | Return the value when it is a string, otherwise an empty string. |
| `positiveNumber` | 88-91 | `value: unknown, fallback: number` | Return the numeric value when it is finite and positive, otherwise the fallback. |
| `buildInvestigationPrompt` | 102-146 | `input: InvestigationCaseInput = {}` | The prompt the child agent receives. |
| `parseInvestigation` | 156-192 | `text: unknown` | Parse the child's answer. |
| `untilDeadline` | 202-229 | `promise: Promise<T>, ms: number` | Await a promise for at most `ms`, resolving with a reason instead of throwing. |
| `outputText` | 235-242 | `result: SubagentResultLike \| undefined \| null` | Visible text of one subagent result. |

### `investigate-record.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `investigationId` | 48-50 | `date: Date = new Date()` | Identifier of one case: the local day plus a short random suffix. |
| `investigationNotice` | 60-82 | `outcome: InvestigationNoticeOutcome, caseInfo: { signature?: unknown; count?: unknown } = {}` | The notice the agent receives for a classified finding. |
| `appendInvestigation` | 93-120 | `dir: string, record: unknown, options: AppendInvestigationOptions = {}` | Append one record to `investigations.ndjson`. |
| `scrubRecord` | 126-135 | `value: unknown, redact: (text: string) => string` | Scrub every string in one record, keeping its shape. |
| `readInvestigations` | 141-158 | `dir: string` | Read every record, newest last. |

### `investigate.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `investigationAgentOptions` | 137-145 | `investigate: InvestigateBlockLike = {}` | Model override for the child agent, from the `investigate` block. |
| `runInvestigation` | 156-271 | `options: RunInvestigationOptions` | One investigation, from spawn to verdict, with its own deadline. |
| `liveParent` | 280-289 | `agents: AgentRegistryLike \| undefined \| null, sessionId: unknown` | The agent a case is spawned under. |
| `remaining` | 292-294 | `deadline: number` | Return the milliseconds left until a deadline, never below zero. |

### `language.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `languageOf` | 49-53 | `value: unknown` | The configured language, normalised. |
| `languageName` | 58-61 | `value: unknown` | The name used in the instruction, for a code that may not be in the map. |
| `languageDirective` | 70-73 | `value: unknown` | The instruction appended to every description that produces prose. |

### `live.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isPlainObject` | 36-38 | `value: unknown` | Whether a value is a plain record the merge descends into. |
| `merge` | 41-49 | `base: unknown, live: unknown` | Merge a live override over the applied base, descending into records. |
| `plainUnknown` | 52-64 | `value: unknown` | Unwrap volatile references recursively, keeping plain values as they are. |
| `plain` | 74-78 | `value: unknown` | Resolve the live references a volatile schema field parses into. |
| `liveConfig` | 83-105 | `ctx: PluginContext, ns: string, fallback: T` | Effective configuration for this plugin. |
| `resetLiveConfig` | 108-110 | none | Clear the cache (tests only). |

### `lock.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `LockError.constructor` | 30-34 | `message: string, code: string = 'busy'` | Create a lock-acquisition error carrying a message and a machine-readable code, busy by default. |
| `sleep` | 38-40 | `ms: number` | Sleep synchronously for `ms` milliseconds. |
| `errorCode` | 43-49 | `error: unknown` | The `code` property of a thrown value, when it carries one. |
| `withLock` | 54-97 | `file: string, fn: () => T, options: WithLockOptions = {}` | Run one callback while holding the lock for `file`. |

### `parse.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalizeFieldName` | 76-78 | `name: string` | Also "see also", "See Also" and "see_also". |
| `parseDocument` | 137-166 | `text: string` | Split a whole document into its preamble and its blocks. |
| `parseBlock` | 174-212 | `raw: string` | Parse one block. |
| `renderEntry` | 217-243 | `entry: ParsedBlock` | Build the canonical text for one entry. |
| `oneLine` | 246-248 | `value: unknown` | A field is one line by construction; a newline in a value would corrupt it. |
| `replaceBlock` | 253-260 | `text: string, id: string, rendered: string` | Replace one block inside a document, leaving every other byte alone. |
| `removeBlock` | 265-279 | `text: string, id: string` | Remove one block, keeping the rest of the file intact. |
| `fileHeader` | 284-286 | `title: string, purpose: string` | The header a fresh store file starts with. |

### `promote.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `resolveTarget` | 87-108 | `target: string, context: ResolveTargetContext` | Where a target lives. |
| `readTarget` | 113-119 | `file: string` | Read a target file, treating absence as empty. |
| `hashOf` | 124-126 | `text: string` | Stable short hash, so a proposal can be checked against the file it read. |
| `skillDocument` | 131-173 | `entry: ProposalEntry, rule: string, name: string` | A whole SKILL.md, for a rule that is too big for one line. |
| `normalizePaths` | 178-192 | `value: string \| string[] \| null \| undefined` | Normalize the paths a scoped rule applies to. |
| `scopedDocument` | 197-214 | `entry: ProposalEntry, rule: string, name: string, paths: string[]` | A scoped rule file, with its path globs in the frontmatter. |
| `buildProposal` | 221-253 | `entry: ProposalEntry, target: string, context: BuildProposalContext` | Build the proposal for one entry. |

### `provider.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `parseFrontmatter` | 43-57 | `raw: string \| null \| undefined` | Parse the small frontmatter subset skill files use. |
| `readSkillFile` | 65-82 | `file: string` | Read and validate a skill file. |
| `createSkillProvider` | 96-152 | `{ file, logger, languageOf }: SkillProviderOptions` | Build the provider object `ctx.skills.registerProvider` expects. |
| `createSkillProvider.load` | 104-116 | none | Load and validate the skill file, re-reading only when it changed. |

### `recall.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalize` | 71-76 | `value: unknown` | Strip accents and case, so matching is lexical over normalized words. |
| `tokens` | 79-83 | `value: string` | The signal words of a text: length at least three, minus stopwords. |
| `searchable` | 86-88 | `row: EntryRow` | The searchable text of one entry row. |
| `hasMarker` | 91-95 | `markers: unknown, text: string` | Whether any marker appears in the text (accent- and case-insensitive). |
| `scopeFits` | 98-107 | `scope: string, cwd: string` | Whether an entry scope covers this working directory. |
| `clip` | 110-114 | `text: string, max: number` | Collapse whitespace and clip to `max` characters with an ellipsis. |
| `score` | 119-141 | `row: EntryRow, query: Set<string>, cwd: string` | Score one entry against a query. |
| `selectLessons` | 146-196 | `{ store, config, cwd = '', query = '', markers = [] }: SelectLessonsOptions` | Select the lessons to show. |
| `recallText` | 203-224 | `{ store, config, context, stateOf }: RecallTextOptions` | Render the system-prompt section for one request. |

### `review-actions.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `keepApplied` | 26-49 | `store: StoreLike, item: ReviewItem, { verdict, note, config = {} }: { verdict: string; note?: string; config?: Partial<ConfigShape> } = {} as { verdict: string; note?: string; config?: Partial<ConfigShape>; }` | Keep a rule and record the verdict. |
| `retireSkill` | 52-59 | `file: string` | Move a skill file aside as `.retired-<ts>`; whether it existed. |
| `reviseSkill` | 62-73 | `file: string, oldRule: string, newRule: string` | Replace the old rule text inside a skill file, keeping a `.bak-<ts>` copy. |
| `retireApplied` | 79-104 | `store: StoreLike, item: ReviewItem, { note, config = {}, logger }: ReviewActionOptions = {}` | Retire a rule: remove it from the target with a backup, close the promotion as rejected and close its source entry as resolved. |
| `reviseApplied` | 109-145 | `store: StoreLike, item: ReviewItem, { rule, note, config = {}, logger }: { rule: string; note?: string; config?: Partial<ConfigShape>; logger?: LoggerLike }` | Revise a rule in place, keeping the promotion applied. |
| `applyAccepted` | 150-180 | `store: StoreLike, item: ReviewItem, { config = {}, logger, onApplied }: ReviewActionOptions & { onApplied?: (result: unknown) => void } = {}` | Apply a promotion that was accepted but never written. |

### `review.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readIfFile` | 96-102 | `file: string` | Read a file, treating absence or any read failure as empty. |
| `hasMarker` | 105-109 | `markers: unknown, text: string` | Whether any marker appears in the text (case-insensitive). |
| `errorMessage` | 112-114 | `error: unknown` | The message of a thrown `Error`, for lock-failure reporting. |
| `isLockError` | 117-119 | `error: unknown` | Whether a thrown value is the store lock failing to be acquired. |
| `resolveReviewPath` | 125-169 | `row: EntryRow, { config, dshHome, allowedRoots = [] }: { config?: Partial<ConfigShape>; dshHome: string; allowedRoots?: string[] }` | Resolve the file a promotion wrote, including the legacy rows that predate the stored `path` field. |
| `canonical` | 172-178 | `file: string` | The real path of a file, falling back to the resolved path when it is absent. |
| `inside` | 181-185 | `root: string, file: string` | Whether a file is the root directory or lives under it. |
| `reviewCandidates` | 190-286 | `store: StoreLike, { config = {}, dshHome, markers, allowedRoots = [] }: { config?: Partial<ConfigShape>; dshHome: string; markers?: string[]; allowedRoots?: string[] } = {} as { config?: Partial<ConfigShape>; dshHome: string; markers?: string[]; allowedRoots?: string[]; }` | Build the review list. |
| `judgeEligible` | 291-293 | `item: ReviewItem` | Whether the judge may see this item. |

### `route-http.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `configOf` | 18-23 | `deps: RouteDeps` | Resolve the effective configuration from a function or a plain object. |
| `strField` | 26-29 | `body: Record<string, unknown>, key: string` | Read one string field from a JSON body, or undefined when absent or not a string. |
| `readJson` | 37-65 | `req: IncomingMessage` | Read and parse a JSON body with a hard size cap. |
| `fail` | 71-78 | `res: ServerResponse, error: unknown, logger?: LoggerLike` | Map a thrown error to an HTTP response: StoreError codes to 404, 413 or 400, anything else to a logged 500. |
| `send` | 84-90 | `res: ServerResponse, status: number, payload: unknown` | Write a JSON response with the given status, a no-store cache header and a UTF-8 JSON content type. |
| `trusted` | 100-113 | `req: IncomingMessage` | Reject cross-site callers. |

### `route-journal.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `sessionParam` | 25-31 | `raw: string \| undefined` | Validate one session id from the query or body. |
| `journalGet` | 36-67 | `url: URL, res: ServerResponse, deps: JournalRouteDeps` | Handle a GET under the journal prefix. |
| `journalPost` | 72-112 | `url: URL, body: Record<string, unknown>, res: ServerResponse, deps: JournalRouteDeps` | Handle a POST under the journal prefix. |

### `route-judge.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `configOf` | 19-24 | `deps: RouteDeps` | Resolve the effective configuration from a function or a plain object. |
| `judgeStatus` | 51-75 | `deps: RouteDeps` | Judge status for GET /judge: config, resolved models, limits and recent log. |
| `judgeOp` | 78-123 | `deps: RouteDeps, body: Record<string, unknown>` | POST /judge ops: save, reset-prompt, probe-fast and run. |

### `route-ruleset.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `configOf` | 23-28 | `deps: RouteDeps` | Resolve the effective configuration from a function or a plain object. |
| `rulesetStatus` | 31-49 | `deps: RouteDeps` | GET /ruleset: report availability and freshness of the generated policy. |
| `rulesetExport` | 52-60 | `deps: RouteDeps` | POST /ruleset/export: regenerate the policy file from accepted rules. |
| `rulesetCandidatesRoute` | 63-67 | `deps: RouteDeps` | GET /ruleset/candidates: applied or verified promotions that carry no check yet. |
| `rulesetSaveCheck` | 74-113 | `deps: RouteDeps, body: Record<string, unknown>` | POST /ruleset/check: attach a generated check to one applied promotion, save it in the store, then export the policy. |

### `route.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createRouteHandler` | 55-75 | `deps: RouteDeps` | Build the panel HTTP handler, rejecting bad URLs, unknown prefixes and untrusted origins before dispatching GET or POST requests. |
| `createRouteHandler.handler` | 57-74 | `req: IncomingMessage, res: ServerResponse` | Handle one panel request by parsing its URL, checking the prefix and origin, and dispatching to GET or POST. |
| `get` | 82-190 | `url: URL, res: ServerResponse, deps: RouteDeps` | Serve the panel read routes for health, summary, consolidate clusters, ruleset, review, entries, one entry and judge status. |
| `post` | 197-395 | `url: URL, req: IncomingMessage, res: ServerResponse, deps: RouteDeps` | Serve the panel write routes for entry and promotion updates, merges, review decisions, settings, language, mode and judge operations. |

### `rules.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ruleProblem` | 43-51 | `rule: string` | Why a rule cannot be applied, or `undefined` when it is fine. |
| `ruleLine` | 64-76 | `rule: string` | Normalize a rule into the one line the file holds. |
| `agentsSnippet` | 87-94 | `entry: RuleSourceEntry \| undefined, rule: string` | The bullet that goes into an `AGENTS.md` file. |
| `rulePresent` | 116-125 | `fileText: string, rule: string` | Whether a normalized rule already appears in a file's text. |
| `findRuleLine` | 132-146 | `fileText: string, rule: string` | Find the bullet that carries a rule, with its provenance. |
| `ruleCount` | 153-163 | `fileText: string, rule: string` | How many bullet lines carry a rule, so the review can flag a duplicate. |
| `normalizeForCompare` | 166-172 | `text: unknown` | Normalize rule text for a presence comparison: case, dashes and punctuation ignored. |

### `ruleset-merge.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `managed` | 28-30 | `rule: ExistingPolicyRule` | Whether a policy rule belongs to this plugin. |
| `ruleDiff` | 33-38 | `a: ExistingPolicyRule, b: RulesetPolicyRule` | Whether two versions of one rule differ in text or bind. |
| `canonicalStringify` | 41-51 | `value: unknown` | Stable JSON text of a parsed value, object keys sorted at every level. |
| `mergePolicy` | 62-101 | `policy: Record<string, unknown>, rules: RulesetPolicyRule[], promotionStates: Map<string, string>` | Merge the generated rules into an existing policy, keeping foreign and edited rules. |
| `pruneBackups` | 104-120 | `policyPath: string, keep: number = LIMITS.backups.rulesetPolicyKept` | Keep the newest policy backups beside the policy and drop the rest. |

### `ruleset-report.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorCode` | 60-62 | `error: unknown` | The `code` of a thrown filesystem error, when it carries one. |
| `rulesetPaths` | 65-71 | `dshHome: string` | Files the ruleset uses by default. |
| `readRulesetReport` | 76-86 | `file: string` | Read the ruleset's last report. |
| `rulesetFreshness` | 91-122 | `dshHome: string` | Whether the last audit is older than the policy it should reflect. |
| `reportSummary` | 125-150 | `report: Record<string, unknown> \| undefined` | Summarize a ruleset report for the panel: header fields plus the first 100 rows. |

### `ruleset.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalizeCheck` | 87-105 | `value: unknown` | Normalize an optional predicate for a rule. |
| `ruleId` | 108-112 | `pattern: string, id: string` | The policy rule id generated for one promotion. |
| `allPromotions` | 126-136 | `store: StoreLike` | Build the policy entries for the applied and verified promotions. |
| `buildRulesetPolicy` | 138-173 | `store: StoreLike, options: RulesetExportOptions = {}` | Build the policy entries for the applied and verified promotions. |
| `rulesetCoverage` | 181-185 | `store: StoreLike` | Count check coverage over every applied or verified promotion. |
| `rulesetCandidates` | 193-199 | `store: StoreLike` | Applied or verified promotions that carry no check yet, ordered by id. |
| `exportRulesetPolicy` | 210-327 | `dshHome: string, store: StoreLike, logger?: LoggerLike, options: RulesetExportOptions = {}` | Write the policy for the ruleset. |

### `scoped.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `parseScopedText` | 76-105 | `text: string` | Parse the small frontmatter this plugin writes. |
| `stripHeading` | 108-112 | `value: string` | Drop the leading `# Heading` line of a rule body. |
| `loadScopedRules` | 117-164 | `dshHome: string` | Read the scoped rules from disk. |
| `globToRegExp` | 175-213 | `glob: string` | Turn one glob into an anchored regular expression. |
| `pathMatches` | 218-225 | `glob: string, filePath: string, cwd: string` | Whether one glob matches a file path. |
| `matchingRules` | 230-232 | `rules: ScopedRule[], filePath: string, cwd: string` | Rules that match one file path. |
| `observeToolCall` | 239-264 | `{ session, event, dshHome, stateOf, logger }: ObserveToolCallOptions = {}` | Observe one `tool/call` and remember the rules it activates. |
| `scopedPrompt` | 269-291 | `{ dshHome, config, context, stateOf }: ScopedPromptOptions = {}` | The system prompt section for the rules activated in this session. |

### `session-events.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isInstructionUpdate` | 52-58 | `data: unknown` | Whether a user-role message is really an instruction update from the host. |
| `registerSessionEvents` | 67-164 | `deps: SessionEventsDeps` | Register the `session/event` listener: tool-call tracking, scoped-rule observation, failure counting and correction classification. |
| `registerTurnNotices` | 173-270 | `deps: TurnNoticesDeps` | Register the `agent/turn-stopping` listener: queued judge notices first, then due-review and stale-audit reminders, then the capture nudge. |

### `session-watch.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createSessionWatch` | 102-343 | `deps: SessionWatchDeps` | Create the per-session watch state for one mount. |
| `createSessionWatch.stateOf` | 109-137 | `id: string` | Get or create the detection state for one session. |
| `createSessionWatch.notify` | 149-154 | `sessionId: string \| undefined, text: string` | Queue one notice for the end of the session turn. |
| `createSessionWatch.takeNotice` | 157-162 | `sessionId: string` | Take every queued notice for one session, joined into one text. |
| `createSessionWatch.markChildSession` | 175-183 | `id: unknown` | Remember one investigation child so its events never feed detection. |
| `createSessionWatch.isChildSession` | 186-188 | `id: string` | Whether one session id is a remembered investigation child. |
| `createSessionWatch.rememberCall` | 198-212 | `state: SessionState, data: unknown` | Remember one tool call for the investigation prompt. |
| `createSessionWatch.investigateEnabled` | 224-226 | none | Start a case when a failure signature crosses the investigate threshold. |
| `createSessionWatch.maybeInvestigate` | 229-269 | `input: { session: SessionLike; state: SessionState; toolName?: string; signature: string; count: number; failure: string; }` | Start one failure investigation when the signature count crosses the configured threshold within the per-session budget, otherwise do nothing. |
| `createSessionWatch.runCase` | 282-340 | `input: { sessionId: string \| undefined; investigate: ConfigShape['investigate']; caseInfo: { tool: string; signature: string; failure: string; count: number; userText: string; cwd: string; calls: { name: string; arguments: string }[]; storePath: string; }; }` | Run one case to its verdict, record it, and deliver it. |

### `settings-writes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setLanguage` | 50-62 | `ctx: PluginContext, requested: string` | Change the store language from the panel. |
| `setPromotionMode` | 76-94 | `ctx: PluginContext, requested: string` | Change the promotion decision mode from the panel. |
| `mergeConfig` | 97-118 | `base: Record<string, unknown> \| undefined, patch: Record<string, unknown> \| undefined` | One-level-deep merge for the plugin configuration patch. |
| `setConfig` | 130-152 | `ctx: PluginContext, patch: Record<string, unknown>` | Write a partial plugin configuration from the settings page. |
| `settingsReport` | 165-188 | `ctx: PluginContext, ns: string` | What the settings service knows about this plugin, for the health route. |

### `store-constants.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorCode` | 34-36 | `error: unknown` | The `code` of a thrown filesystem error, when it carries one. |
| `StoreError.constructor` | 42-46 | `code: string, message: string` | Create a store error carrying a machine-readable code and a message for a caller-preventable failure. |
| `int` | 61-64 | `value: unknown` | Parse an integer field, treating anything unparseable as zero. |
| `slug` | 69-77 | `value: unknown, max = 64` | Normalize a slug: lower case, runs of anything else collapse to one hyphen. |
| `kindPrefixOf` | 80-86 | `id: unknown` | The kind whose id prefix matches `id`, if any. |
| `kindOf` | 89-95 | `id: string` | The kind of an entry id, failing when the prefix is not a known one. |
| `patternKey` | 98-102 | `block: ParsedBlock` | The recurrence key of a block: slug pattern plus scope. |
| `sizeOf` | 105-109 | `entry: { fields?: Record<string, string>; sections?: Record<string, string> }` | The character size the entry limit counts: prose plus fields. |

### `store-read.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createStoreReader` | 11-331 | `storeState: StoreState` | Build the read side of the store over the shared state. |
| `createStoreReader.ensure` | 21-32 | none | Create the store directory and files on first use, then read each kind. |
| `createStoreReader.read` | 35-59 | `kind: StoreKind` | Read one kind from disk, replacing its cached copy. |
| `createStoreReader.reindex` | 62-75 | none | Rebuild the id and pattern maps from every cached document. |
| `createStoreReader.refresh` | 81-95 | none | Reload any file that changed on disk (a person editing, another process). |
| `createStoreReader.livePromotion` | 100-108 | `key: string` | Find the promotion that still governs a pattern, if any. |
| `createStoreReader.search` | 113-148 | `query: SearchQuery = {}` | Query entries, newest first. |
| `createStoreReader.matches` | 151-172 | `block: ParsedBlock, needle: string` | Whether a block's searchable text contains the needle. |
| `createStoreReader.toRow` | 175-217 | `block: ParsedBlock` | The shape the panel and the search tool return for one entry. |
| `createStoreReader.get` | 220-225 | `id: string` | One entry row plus its raw block text, if it exists. |
| `createStoreReader.stats` | 228-289 | none | Counters for the panel and for a cheap status answer. |
| `createStoreReader.promotionFor` | 292-302 | `pattern: string` | The promotion still governing a pattern, if any. |
| `createStoreReader.approved` | 305-313 | none | Promotions a person approved that no session has applied yet. |

### `store-write.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createStoreWriter` | 12-383 | `storeState: StoreState, reader: StoreReader` | Build the write side of the store over the shared state and the reader. |
| `createStoreWriter.lock` | 23-30 | `fn: () => T` | Serialize every write. |
| `createStoreWriter.backup` | 33-50 | `kind: StoreKind` | Copy a file into `backups/` before it is rewritten, keeping the last 20. |
| `createStoreWriter.write` | 53-69 | `kind: StoreKind, text: string` | Write through a temp file in the same directory, then rename. |
| `createStoreWriter.merge` | 72-89 | `block: T, patch: MergePatch` | Merge a field patch into a block and render it. |
| `createStoreWriter.assertSize` | 92-100 | `entry: { fields?: Record<string, string>; sections?: Record<string, string> }` | Fail when an entry would exceed the configured character limit. |
| `createStoreWriter.createPromotion` | 103-143 | `entry: ParsedBlock, reason: string` | Create the pending promotion governing an entry, unless one already does. |
| `createStoreWriter.appendRaw` | 146-158 | `block: RenderableBlock` | Append a rendered block to its file, returning the indexed copy. |
| `createStoreWriter.logRaw` | 163-249 | `input: LogInput` | Log one learning. |
| `createStoreWriter.runLocked` | 252-259 | `fn: () => T` | Run one store mutation under the per-store lock. |
| `createStoreWriter.log` | 262-264 | `input: LogInput` | Record one entry under the store lock. |
| `createStoreWriter.writeBlock` | 267-276 | `block: ParsedBlock` | Replace one block in its file. |
| `createStoreWriter.maybePromote` | 279-289 | `entry: ParsedBlock` | Promote the store entry to a pending promotion when the threshold is met. |
| `createStoreWriter.updateRaw` | 298-358 | `id: string, patch: EntryPatch` | Update an entry's fields or prose. |
| `createStoreWriter.update` | 361-363 | `id: string, patch: EntryPatch` | Change one entry or promotion under the store lock. |

### `store.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `openStore` | 48-300 | `options: OpenStoreOptions` | Open the store. |
| `openStore.removeRaw` | 91-102 | `id: string` | Remove one entry (the unlocked body of `remove`). |
| `openStore.updateManyRaw` | 105-133 | `patches: { id: string; patch: EntryPatch }[]` | Apply several updates under one lock, restoring every block if one fails. |
| `openStore.updateMany` | 136-138 | `patches: { id: string; patch: EntryPatch }[]` | Apply several updates under one lock, restoring every block if one fails. |
| `openStore.remove` | 141-143 | `id: string` | Remove one entry under the store lock. |
| `openStore.mergeEntriesRaw` | 146-243 | `canonicalId: string, ids: string[]` | Merge a cluster of entries into a canonical one, under the store lock. |
| `openStore.mergeEntries` | 246-248 | `canonicalId: string, ids: string[]` | Merge a cluster of entries into a canonical one, under the store lock. |
| `openStore.proposePromotionRaw` | 256-273 | `id: string, proposal: ProposalInput` | Record a proposal on the promotion that governs this entry. |
| `openStore.proposePromotion` | 276-278 | `id: string, proposal: ProposalInput` | Record one manual proposal under the store lock. |

### `sweep.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `applyPromotion` | 93-183 | `store: StoreLike, promo: PromotionRecordLike, options: ApplyPromotionOptions = {}` | Apply one promotion and settle both records. |
| `applyPromotions` | 193-230 | `store: StoreLike, options: { target: string; config?: SweepConfigLike; logger?: LoggerLike; onApplied?: ApplyPromotionOptions['onApplied'] }` | Apply pending promotions to the agents file. |
| `resolveAged` | 241-270 | `store: StoreLike, options: { config?: SweepConfigLike }` | Close pending entries that aged without repeating. |
| `sweep` | 276-282 | `store: StoreLike, options: SweepOptions` | Run one maintenance pass: close stale entries, then apply rules. |

### `target-files.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `writeSkillRaw` | 26-38 | `target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike` | Create one skill file and read it back. |
| `writeSkill` | 41-43 | `target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike` | Create one whole skill file under the target's lock, refusing to overwrite a different existing skill. |
| `writeScopedRuleRaw` | 49-67 | `target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike` | Create one scoped rule file. |
| `writeScopedRule` | 70-72 | `target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike` | Create one whole scoped rule file under the target's lock, refusing to overwrite a different existing rule. |

### `tools-entries.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `logTool` | 22-100 | `deps: { store: StoreLike; note: (exec: ToolExecLike, info: { id: string; promotion: string \| undefined }) => NoteResult \| undefined \| null \| void; directive: string; }` | `learning_log`: record one lesson. |
| `searchTool` | 108-154 | `deps: { store: StoreLike }` | `learning_search`: read what the store already knows. |
| `updateTool` | 162-245 | `deps: { store: StoreLike; configOf: () => ConfigShape; directive: string }` | `learning_update`: change one entry or move a promotion. |

### `tools-judge.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `judgeTool` | 18-60 | `deps: { judge: JudgeEngine; configOf: () => ConfigShape; directive: string }` | The judge tool: same engine the panel button uses. |

### `tools-maintenance.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `consolidateTool` | 19-41 | `deps: { store: StoreLike; configOf: () => ConfigShape }` | `learning_consolidate`: show near-duplicate active entries without merging. |
| `mergeTool` | 49-79 | `deps: { store: StoreLike }` | `learning_merge`: merge one consolidation group explicitly. |

### `tools-promote.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `modeOf` | 21-23 | `config: ConfigShape \| undefined \| null` | Which decision path this deployment uses. |
| `promoteTool` | 31-174 | `deps: { store: StoreLike; configOf: () => ConfigShape; dshHome: string; directive: string; onApplied?: () => void; }` | `learning_promote`: turn a pattern into permanent behaviour. |

### `tools-support.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `jsonSafe` | 17-30 | `value: unknown` | Recursively drop undefined fields so the result satisfies the JSON schema. |
| `renderJson` | 46-48 | `_args: unknown, value: JsonValue` | Render one JSON value as a single text block for the model. |
| `strAt` | 54-61 | `value: unknown, keys: string[]` | Read a nested string field from an untyped execution object. |
| `cwdOf` | 69-75 | `exec: ToolExecLike` | The session working directory, when the caller has one. |
| `sessionOf` | 78-84 | `exec: ToolExecLike` | The session id, when the host exposes one. |

### `tools.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `registerTools` | 67-118 | `ctx: PluginContext, deps: RegisterToolsDeps` | Register the model-callable learning tools and return sync and dispose handles for language changes and teardown. |
| `registerTools.mount` | 76-95 | `language: string` | Register every tool once with the current language directive. |
| `registerTools.sync` | 100-108 | none | Re-register the tools when the configured language changed. |

### `types.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readService` | 68-72 | `ctx: PluginContext, name: string` | Read one optional host service from the narrow plugin context. |
<!-- agents-index:end -->

<!-- folder-indexes:begin -->
## Folder indexes

- [src/client/AGENTS.md](client/AGENTS.md)
- [src/journal/AGENTS.md](journal/AGENTS.md)
- [src/judge/AGENTS.md](judge/AGENTS.md)
<!-- folder-indexes:end -->
