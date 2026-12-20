# judge

<!-- agents-index:begin -->
## Index

### `clamp.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 8-14 | `error: unknown` | The message of an unknown thrown value, as the original `error?.message ?? |
| `errorStatus` | 17-22 | `error: unknown` | The `status` of an unknown thrown value, when it carries one. |
| `errorBody` | 25-31 | `error: unknown` | The `body` of an unknown thrown value, when it is a string. |
| `matchesMarker` | 37-41 | `text: string, markers: string[] \| undefined` | Whether `text` contains any non-empty marker, case-insensitively. |
| `clampInt` | 44-48 | `value: unknown, min: number, max: number, fallback: number` | Parse `value` as an integer clamped to [`min`, `max`], or `fallback` when it is not finite. |
| `clampNumber` | 51-55 | `value: unknown, min: number, max: number, fallback: number` | Coerce `value` to a number clamped to [`min`, `max`], or `fallback` when it is not finite. |
| `round` | 58-61 | `value: unknown` | Round `value` to two decimal places, or 0 when it is not finite. |

### `fast.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `FastJudgeError.constructor` | 102-107 | `message: string, status?: number, body?: string` | Create a fast-judge error carrying an optional HTTP status and response body. |
| `endpointOf` | 113-120 | `config: FastTransportConfig \| undefined \| null` | The endpoint URL for a configuration. |
| `modelOf` | 125-128 | `config: FastTransportConfig \| undefined \| null` | Model id for a configuration. |
| `describeQuestions` | 133-142 | `questions: Record<string, FastQuestionSpecLike>` | The shared answer shape a chat model is asked for. |
| `unfence` | 161-165 | `text: unknown` | Strip the wrapper models add even when told not to. |
| `normalizeAnswer` | 170-203 | `raw: unknown` | Normalize one answer into `{type, choice, confidence, probabilities}`. |
| `normalizeAnswers` | 208-217 | `raw: unknown, questions: Record<string, FastQuestionSpecLike>` | Normalize a whole answers object against the questions asked. |
| `resolveSecret` | 229-251 | `config: FastTransportConfig \| undefined \| null, resolveCredential?: CredentialResolver` | Resolve the shared secret for this configuration. |
| `authHeaders` | 257-274 | `config: FastTransportConfig \| undefined \| null, resolveCredential?: CredentialResolver` | Headers for one call. |
| `askFast` | 279-323 | `options: AskFastOptions` | Ask the fast judge. |
| `extractChatAnswers` | 328-347 | `payload: unknown` | Pull the answers object out of an OpenAI-compatible response. |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createJudge` | 44-393 | `deps: JudgeDeps` | Build the judge. |
| `createJudge.rawSnippet` | 49-50 | `text: unknown` | Scrubbed, clipped snippet of one text value for the judge prompt, or undefined when empty. |
| `createJudge.pluginsLimits` | 54-65 | none | Judge limits from the plugin configuration, clamped to their ranges. |
| `createJudge.judgeFile` | 68-70 | none | Read the judge.json config file from the store directory. |
| `createJudge.resolveModels` | 73-75 | `config: JudgeFileConfig` | Resolve the stage-2 model list for one judge file config. |
| `createJudge.agentsExcerpt` | 78-86 | `maxChars: number` | Read up to maxChars of the deployment AGENTS.md for the prompt, or empty when unreadable or disabled. |
| `createJudge.patternsOf` | 89-95 | none | Pattern summaries from store stats for the judge prompt, or empty on failure. |
| `createJudge.probeFast` | 107-142 | `override?: FastTransportConfig` | One cheap call to prove the fast judge is reachable and understood. |
| `createJudge.pendingEntries` | 145-155 | `limit?: number` | Promotions a person approved that no session has applied yet. |
| `createJudge.entryOf` | 158-160 | `id: unknown` | One store entry by id, as the judge target lookup. |
| `createJudge.autoAllowed` | 168-172 | `maxPerHour: number` | Whether the automatic judge is still under its hourly budget. |
| `createJudge.queue` | 182-199 | `id: string, sessionId?: string` | Queue one entry for the automatic judgment. |
| `createJudge.drainAuto` | 202-226 | none | Drain the automatic judgment queue one entry at a time. |
| `createJudge.autoState` | 229-231 | none | Queue length, for tests and for the panel's health line. |
| `createJudge.status` | 234-241 | none | Current run state for the panel and for a page that was just reloaded. |
| `createJudge.start` | 250-273 | `request: JudgeRequest = {}` | Start a judgment without holding the HTTP request open. |
| `createJudge.reviewRules` | 280-309 | `request: { items?: RuleReviewItem[] } = {}` | Review rules that were already accepted. |
| `createJudge.judgeInvestigation` | 321-377 | `request: JudgeInvestigationRequest = {}` | Classify one failure investigation. |

### `llm.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `JudgeCallError.constructor` | 89-93 | `message: string, kind?: string` | Create a judge-call error carrying an optional failure kind. |
| `failureMessage` | 97-103 | `failure: unknown` | The message of an unknown thrown value, as the original `error?.message ?? |
| `collectText` | 108-122 | `stream: AsyncIterable<LlmStreamChunk>` | Accumulate the visible text of one stream. |
| `askJudgeModel` | 127-161 | `options: AskJudgeModelOptions` | Ask one model for one answer. |

### `log.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readJudgeLog` | 17-34 | `dir: string, count = 6` | The last few judgment lines, for the panel's "what happened" line. |

### `models.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `resolveJudgeModels` | 149-164 | `config: JudgeFileConfig, defaultModelOf?: () => DefaultModelSelection \| undefined \| null` | The models stage 2 will call: the configured list, or the DSH default. |
| `investigationModel` | 174-187 | `fallback: JudgeModelSelection \| undefined, request: { provider?: string; model?: string } \| undefined` | The model one investigation verdict is asked of. |
| `listJudgeModels` | 193-215 | `llm: JudgeCatalogService \| undefined \| null` | Ask every registered provider for its catalogue, tolerating one that throws. |

### `parse.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 67-73 | `error: unknown` | The message of an unknown thrown value, as the original `error?.message ?? |
| `recordOf` | 79-82 | `value: unknown` | Narrow a parsed JSON value to a record, or `undefined` when it is not a plain object. |
| `extractJson` | 87-95 | `text: unknown` | Strip a fenced block and take the outermost JSON object. |
| `parseVerdict` | 100-147 | `text: unknown, options: ParseOptions = {}` | Parse and validate one judge answer. |
| `parseRuleReview` | 152-192 | `text: unknown, options: ParseOptions = {}` | Parse one rule-review answer. |
| `parseInvestigationVerdict` | 201-232 | `text: unknown` | Parse one investigation verdict. |

### `prompt.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `clip` | 176-180 | `text: unknown, maxChars: number` | Cut text to a byte budget without splitting a UTF-8 sequence badly enough to matter for a prompt (Buffer cut is only used for the size check). |
| `neutralize` | 187-189 | `text: unknown` | Remove lines that would look like the message's own section headers, so an entry cannot forge a new section or a new instruction block. |
| `buildUserMessage` | 195-228 | `entry: PromptEntry \| EntryRow, context: BuildUserMessageContext = {}` | Build the user message for one entry. |
| `describePriorScreen` | 234-248 | `screen: PriorScreen \| undefined \| null` | Readable form of the fast judge's answers. |
| `buildRuleReviewMessage` | 272-293 | `item: RuleReviewItem, context: { maxChars?: number } = {}` | Build the user message for a rule review. |
| `buildInvestigationMessage` | 333-353 | `investigation: string, caseInfo: InvestigationCaseInfo = {}, context: { maxChars?: number } = {}` | Build the user message for one investigation verdict. |

### `questions.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildFastState` | 94-120 | `entry: PromptEntry \| EntryRow, context: FastStateContext = {}` | The state the classifier reads. |
| `choiceOf` | 125-143 | `answer: unknown` | Extract a normalized choice and clamped confidence from one answer, falling back to its highest-probability criterion. |
| `composeVerdict` | 152-191 | `answers: Record<string, unknown> \| undefined \| null` | Turn the classifier's answers into a verdict. |

### `run.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createJudgeRun` | 63-370 | `context: JudgeRunContext` | Build the judge run loop over one assembled context. |
| `createJudgeRun.judge` | 71-288 | `request: JudgeRequest = {}` | Judge a batch of entries. |
| `createJudgeRun.judgeWithModel` | 293-367 | `{ row, model, llm, sessionId, prompt, excerpt, patterns, priorScreen, limits, }: { row: EntryRow \| StoreEntry; model: JudgeModelSelection; llm: JudgeLlmService; sessionId?: string; prompt: string; excerpt: string; patterns: PatternSummary[]; priorScreen?: PriorScreen \| FastStageResult; limits: PluginJudgeLimits; }` | Ask one text model, retrying once when it answers outside the contract. |

### `settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `defaultConfig` | 93-120 | none | Everything the judge reads when `judge.json` says nothing. |
| `errorMessage` | 123-129 | `error: unknown` | The message of an unknown thrown value, as the original `error?.message ?? |
| `errorCode` | 132-138 | `error: unknown` | The `code` of an unknown thrown value (`ENOENT` and friends). |
| `isHeaderMap` | 141-144 | `value: unknown` | Whether a value is a plain record of string header values. |
| `clampNumber` | 147-151 | `value: unknown, min: number, max: number` | Coerce a value to a number clamped to [min, max], or min when not finite. |
| `autoConfig` | 156-161 | `raw: unknown, fallback: JudgeAutoConfig` | The automatic judgment switch and its hourly budget. |
| `validateConfig` | 166-255 | `input: unknown` | Validate and normalize a whole judge configuration. |
| `readJudgeConfig` | 260-278 | `dir: string` | Read `judge.json`, falling back to defaults when it is missing or broken. |
| `writeJudgeConfig` | 283-302 | `dir: string, input: unknown` | Write the whole configuration, atomically, keeping one backup. |
| `effectivePrompt` | 308-311 | `config: { prompt?: unknown } \| null \| undefined` | The prompt the judge actually uses: the user's text when there is one, the built-in default otherwise. |
| `appendJudgeLog` | 316-329 | `dir: string, line: unknown` | Append one judgment line to the audit log, capping the file size. |

### `verdict.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `aggregate` | 154-229 | `results: JudgeOutcomeInput[]` | Aggregate several text judges into one verdict. |
| `shouldEscalate` | 235-245 | `{ fast, config, force }: ShouldEscalateOptions` | Whether stage 2 has to run. |
| `applyVerdict` | 282-385 | `row: EntryRow \| StoreEntry, result: VerdictLike, options: ApplyVerdictOptions, context: ApplyVerdictContext` | Mark the entry as judged and apply what the verdict allows. |
<!-- agents-index:end -->
