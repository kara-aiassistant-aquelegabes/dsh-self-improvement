# test

<!-- agents-index:begin -->
## Index

### `apply-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeContext` | 79-128 | none | A fake plugin context capturing handlers, tools, effects, route and skill provider. |
| `fakeContext.emit` | 124-126 | `name: string, ...args: unknown[]` | Dispatch one named event to every handler registered for it. |
| `mount` | 131-144 | `overrides: Record<string, unknown> = {}` | Mount the plugin in a temporary data directory with a fake context. |

### `apply-session.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mountOnce` | 227-236 | none | Mount the plugin once against the seeded home and store. |

### `client-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `copySparse` | 99-106 | `source: readonly unknown[] \| undefined` | Copy an array keeping sparse holes as absent own properties. |
| `isRenderedNode` | 109-111 | `value: unknown` | Check whether a value is a structural node produced by the React stub. |
| `createPrimitives` | 116-125 | `names: readonly string[] = PRIMITIVE_NAMES` | Build one named stub per primitive, preserving its display name. |
| `createPrimitives.component` | 120-120 | none | Placeholder component exported under the primitive display name. |
| `loadClient` | 131-212 | `options: LoadClientOptions = {}` | Evaluate the built lazy-CJS bundle and return its registration, module exports and hook harness. |
| `loadClient.createElement` | 142-144 | `type: unknown, props: Record<string, unknown> \| null, ...children: unknown[]` | Create one React element node with normalized props. |
| `loadClient.useState` | 147-165 | `initial: unknown` | Provide forced or initial hook state and record every later update. |
| `loadClient.useState.setValue` | 157-163 | `next: unknown` | Replace the hook value and remember the update for assertions. |
| `loadClient.resetHooks` | 205-209 | none | Restart hook indexing and clear recorded updates before a fresh render. |
| `applyClient` | 219-253 | `module: ClientModule, options: ApplyClientOptions = {}` | Apply the client module to a stub context and capture its slot, locale, inject and effect registrations. |
| `makeT` | 259-270 | `dict: Record<string, string>` | Build a translator from a flat dictionary, filling {name} placeholders and falling back to the raw key when a key is missing. |
| `makeT.translate` | 261-268 | `key: string, params?: Record<string, unknown>` | Translate one key and fill its {name} placeholders. |
| `renderComponent` | 277-284 | `client: ClientHandle, component: ClientComponent, props: Record<string, unknown> = {}` | Render one component with a fresh hook cursor and the given props. |
| `walk` | 289-302 | `node: unknown, visit: (node: RenderedNode) => void` | Visit rendered nodes depth-first, descending into arrays, node children and props.children. |
| `findAll` | 308-314 | `root: unknown, predicate: (node: RenderedNode) => boolean` | Collect every rendered node matching a predicate, in walk order. |
| `findByType` | 320-322 | `root: unknown, type: unknown` | Return the first rendered node whose type equals the given component or element name. |
| `textOf` | 327-329 | `node: unknown` | Serialize a rendered tree to JSON for text assertions. |
| `recordProp` | 335-339 | `node: RenderedNode, key: string` | Read an object-valued prop, failing when it is missing or not an object. |
| `listProp` | 345-349 | `node: RenderedNode, key: string` | Read an array-valued prop, failing when it is missing or not an array. |
| `callbackProp` | 355-359 | `node: RenderedNode, key: string` | Read a function-valued prop so a test can invoke it, failing when it is missing or not a function. |

### `client.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `handle` | 7-16 | none | Load the built client bundle with the extra primitives its tests use. |
| `opts` | 32-33 | `name: string` | Read the registration options recorded under one slot name. |

### `consolidate.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setup` | 28-63 | none | Open a temporary store seeded with near-duplicate, unrelated and already-promoted entries. |

### `investigate-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 7-9 | none | Create a fresh temporary directory for one investigation test. |
| `fakeJudge` | 34-45 | `answer: JudgeInvestigationResult = { ok: true, verdict: 'fix_now', confidence: 0.9, reason: 'the evidence names the cause', model: 'p/m' }` | A judge that answers one investigation verdict. |
| `fakeSubagents` | 55-76 | `{ text = JSON.stringify(finding), result, startActivation, dispose = () => {} }: FakeSubagentsOptions = {}` | A subagents service whose activation answers one text. |

### `investigate-mount-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeContext` | 69-101 | none | A context with the services `apply` reads, including the optional ones. |
| `fakeContext.emit` | 97-99 | `name: string, ...args: unknown[]` | Dispatch one named session event to every handler registered for it. |
| `fakeLlm` | 104-114 | `verdict: JudgeVerdictLike` | The judge's model service, answering one investigation verdict. |
| `fakeSubagents` | 132-151 | `options: FakeSubagentsOptions = {}` | A delegation service that records every activation and answers one finding. |
| `mount` | 167-212 | `options: MountOptions = {}` | Mount the plugin against a fake context in a temporary home, with investigation services wired. |
| `fail` | 215-226 | `emit: EmitFn, sessionId: string, { callId, name = 'bash', text = 'command not found: pnpm' }: { callId: string; name?: string; text?: string }` | One failed tool call, the way the session log carries it. |
| `waitFor` | 229-236 | `predicate: () => boolean, timeoutMs = 3000` | Poll a predicate until it holds or the timeout passes, reporting which happened. |

### `investigate.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `redact` | 158-158 | `text: string` | Replace GitHub-token-shaped strings with a redaction marker. |

### `journal-capture.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `flush` | 13-13 | none | Flush pending microtasks and timer callbacks. |
| `session` | 16-18 | `id = 's1', extra: Record<string, unknown> = {}` | A session object as session/event delivers it. |
| `turnStart` | 21-21 | `turn: number` | A turn/start event for the given turn. |
| `turnEnd` | 23-23 | `turn: number` | A turn/end event for the given turn. |
| `human` | 25-28 | `text: string, source: Record<string, unknown> = { kind: 'user' }` | A human user/message event with the given source. |
| `assistant` | 30-33 | `text: string, turn = 1` | An assistant/message event for the given turn. |
| `toolCall` | 35-38 | `name: string, callId = 'c1'` | A tool/call event for the given tool and call id. |
| `toolError` | 40-43 | `text: string, callId = 'c1'` | A failed tool/result event for the given call id. |
| `harness` | 46-104 | `options: { child?: (id: string) => boolean; config?: Record<string, unknown> } = {}` | Fake clock and capture harness. |
| `harness.behavior` | 53-53 | none | Replace the idle callback's answer in one test. |

### `journal-config.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `temp` | 20-20 | none | Create a fresh temporary directory for one journal config test. |
| `execute` | 100-101 | `args: Record<string, unknown>` | Execute the tool with the minimal execution context. |

### `journal-consolidate.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `temp` | 15-15 | none | Create a fresh temporary directory for one consolidation test. |
| `setup` | 48-91 | `options: { mode?: string; every?: number; model?: boolean; text?: string; agentsFile?: string } = {}` | Build one consolidation environment with a fake LLM. |
| `setup.config` | 68-74 | none | Configuration for the consolidator under test. |
| `setup.addJournal` | 85-89 | `title: string, iso: string` | Append one journal entry and return its id. |

### `journal-generate.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `temp` | 16-16 | none | Create a fresh temporary directory for one generator test. |
| `pending` | 21-36 | `overrides: Partial<PendingJournal> = {}` | Pending interaction used by most tests. |
| `answer` | 39-55 | `overrides: Record<string, unknown> = {}` | Build a valid journal answer with the given overrides. |
| `setup` | 58-89 | `options: { text?: string; model?: JournalModel \| undefined; scrub?: (text: string) => string } = {}` | Build a generator with a fake LLM stream. |

### `journal-route.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `temp` | 13-13 | none | Create a fresh temporary directory for one route test. |
| `config` | 22-30 | none | Configuration the journal engine reads during the test. |
| `append` | 40-44 | `title: string, iso: string` | Append one journal entry and return its id. |
| `config` | 123-131 | none | Configuration the journal engine reads during the test. |

### `journal-store.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `dir` | 9-9 | none | Create a fresh temporary journal store directory. |
| `append` | 14-19 | `store: ReturnType<typeof openJournalStore>, title: string, now = new Date('2026-12-30T12:00:00-03:00')` | Append one simple journal entry. |

### `journal-timer-capture.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `flush` | 13-13 | none | Flush pending microtasks and timer callbacks. |
| `session` | 16-18 | `id = 's1'` | A session object as session/event delivers it. |
| `human` | 21-24 | `text: string` | A human user/message event. |
| `turnEnd` | 27-27 | `turn: number` | A turn/end event for the given turn. |
| `harness` | 30-103 | `options: { config?: Record<string, unknown>; dir?: string; startNow?: number } = {}` | Fake clock and capture harness for timer tests. |
| `harness.behavior` | 43-43 | none | Replace the idle callback's answer in one test. |

### `journal-timer.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `read` | 20-20 | `file: string` | Read one repository file as UTF-8 text. |

### `judge-auto.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeContext` | 74-118 | `verdict: JudgeVerdict, options: { text?: string } = {}` | A fake plugin context whose LLM answers one verdict and whose calls are recorded. |
| `fakeContext.emit` | 114-116 | `name: string, ...args: unknown[]` | Dispatch one named event to every handler registered for it. |
| `mount` | 128-151 | `options: MountOptions = {}` | Mount the plugin in a temporary home with auto-judge config and a stub LLM. |
| `waitFor` | 154-161 | `predicate: () => boolean, timeoutMs = 3000` | Poll a predicate until it holds or the timeout passes, reporting which happened. |

### `judge-engine-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `screen` | 64-71 | `{ durability = 'licao', duplicate = 'novo', actionable = 'especifica', promotion = 'depois', confidence = 0.9 }: ScreenOptions = {}` | A complete fast-judge answer set. |
| `setup` | 82-156 | `options: SetupOptions = {}` | Build a judge over a temporary store with fake fast and LLM transports, plus one seeded entry. |
| `setup.fetchImpl` | 98-102 | none | Answer fast-judge requests locally, counting calls and optionally failing. |
| `judgeLogLines` | 158-168 | `dir: string, stage = 'text'` | Read one stage's rows from the judge log file in the given directory. |

### `judge-models.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ClassCatalogue.registration` | 13-17 | `provider: string` | Return the models registered for one provider route, failing when absent. |
| `ClassCatalogue.listProviders` | 20-22 | none | Report the one provider this fake catalogue serves. |
| `ClassCatalogue.listModels` | 25-27 | `provider: string` | Answer the provider catalogue through the instance registry. |

### `judge-route.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `start` | 31-78 | `overrides: StartOverrides = {}` | Start the route handler on an ephemeral port against a temporary store and a fake judge. |

### `judge-session.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `captureLlm` | 16-31 | `text = '{"verdict":"fix_now","confidence":0.9,"reason":"clear"}'` | An LLM stub that records each stream request and answers one fixed text. |
| `ask` | 34-47 | `options: { sessionId?: string } = {}` | Ask the judge model through the stub and return the one captured request. |

### `judge.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `answer` | 15-15 | `choice: string, confidence: number` | Build one choice answer with its confidence. |
| `store` | 247-247 | `name: string` | Fake credential store answering one known key name. |
| `fetchImpl` | 296-306 | `url: string, init: { body?: string; headers?: Record<string, string> }` | Fake transport answering both fast protocols and recording each call. |
| `fetchImpl` | 321-321 | none | Fake transport that always rejects with a 401 credential failure. |

### `language.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setup` | 26-43 | `config: Partial<ConfigShape> = {}` | A store in a throwaway directory with the mounted tools. |

### `lock.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempFile` | 9-12 | none | Return a fresh file path inside a new temporary directory. |

### `mode.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `contextWith` | 18-20 | `settings: FakeSettings \| undefined` | A plugin context whose settings service is the given fake, if any. |

### `plugin-ui-composer-timer.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `read` | 9-9 | `file: string` | Read one repository file as UTF-8 text. |

### `plugin-ui-journal.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `read` | 11-11 | `file: string` | Read one repository file as UTF-8 text. |

### `plugin-ui-standards.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `read` | 19-19 | `file: string` | Read one repository file as UTF-8 text. |
| `constantOf` | 33-37 | `name: string` | Read one single-quoted string constant declared in the client data source. |
| `placeholders` | 67-69 | `text: string` | List the sorted {name} placeholders in one text. |

### `recall.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setup` | 11-62 | none | Open a temporary store seeded with global, scoped, promoted, resolved and private entries. |
| `stateOf` | 101-101 | none | Report the canned last user text the recall tests run against. |

### `repair.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `loadRepairModule` | 49-52 | none | Load the plain .mjs repair script, which carries no type declarations. |
| `encode` | 82-87 | `rows: readonly unknown[]` | Build a log the way the harness frames one: a header frame, then body frames. |
| `decode` | 95-102 | `buffer: Buffer` | Decode a log back into its rows. |
| `corruptRows` | 109-126 | none | A log with one nudge stored as a bare string, which is the 0.1.2 defect. |
| `scratch` | 129-134 | `rows: readonly unknown[]` | Write rows as a framed session log in a fresh temporary directory. |

### `review.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setup` | 18-53 | none | Open a temporary store and home with one applied promotion ready to review. |

### `route-cases.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `seedPromotion` | 220-240 | `store: Awaited<ReturnType<typeof start>>['store'], pattern: string, options: { state: string; check?: string } = { state: 'applied' }` | Seed one promotion in the given state, with or without a check. |
| `postJson` | 243-250 | `base: string, route: string, body: unknown` | POST one JSON body to a panel route. |

### `route-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `start` | 29-75 | `options: StartOptions = {}` | Start the route handler on an ephemeral port against a temporary store with one entry. |

### `ruleset-bridge.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `stubStore` | 22-32 | `promotions: StubPromotion[]` | A store stub honoring the real search contract: one page capped at 200 entries. |
| `tempHome` | 35-40 | none | A fresh DSH home in a temp directory, with the workspace folder ready. |

### `ruleset.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setup` | 14-36 | none | Open a temporary store and home holding one applied promotion with a check. |

### `scoped.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setup` | 11-17 | `rules: Record<string, string>` | Write the given scoped rules into a fresh temporary DSH home. |
| `stateOf` | 77-77 | none | Return the one session state the observation test asserts against. |
| `event` | 80-83 | `name: string, file: string` | Build one tool-call event carrying a tool name and a file path. |

### `steer-shape.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `splicedArguments` | 24-55 | `source: string` | Extract the argument of every `agent.steer(...)` / `agent.followup(...)` call. |
| `buildsMessage` | 67-70 | `argument: string` | Whether one argument builds a message rather than passing text through. |
| `libFiles` | 73-81 | `dir: string = path.join(ROOT, 'src')` | Every TypeScript file in `src/`. |

### `store.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 10-12 | none | Create a fresh empty temporary store directory. |
| `read` | 15-17 | `dir: string, name: string` | Read one file from a store directory as UTF-8 text. |

### `sweep-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 25-27 | none | Create a fresh temporary directory for one sweep fixture. |
| `rewriteSection` | 38-44 | `store: StoreLike, file: string, heading: string, body: string` | Replace the prose of one section in a store file, then reopen it. |
| `rewriteField` | 47-53 | `store: StoreLike, file: string, field: string, value: string, all = false` | Replace every occurrence of a `- Field: value` line in a store file. |
| `setField` | 62-72 | `store: StoreLike, file: string, id: string, field: string, value: string` | Set a field on a block, adding the line when the block does not carry it. |
| `storeWithPromotion` | 81-99 | `options: StoreWithPromotionOptions = {}` | A store holding one entry past the threshold, with the promotion the store created for it. |
| `storeWithEntry` | 107-118 | `options: StoreWithEntryOptions = {}` | A store with one plain entry and no promotion, for the closing rules. |
| `run` | 121-121 | `store: StoreLike, config: SweepConfigLike, dshHome?: string` | Run the sweep over the given store and config. |

### `sweep-mount.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeContext` | 24-34 | none | A context with just enough surface for `apply` to mount. |
| `tempDir` | 37-39 | none | Create a fresh temporary directory for one sweep-mount test. |
| `seedPromotion` | 53-69 | `dir: string` | A store with one entry past the threshold and the promotion it produced, written to disk before the plugin mounts. |

### `tools.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setup` | 48-64 | `options: { mode?: string } = {}` | Open a temporary store and register the tools into a fake registry. |
<!-- agents-index:end -->
