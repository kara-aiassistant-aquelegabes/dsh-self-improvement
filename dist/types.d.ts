/**
 * Shared shapes for the Host half: the narrow Cordis context, the store
 * records every module reads, and the effective configuration after schema
 * defaults and volatile unwrapping.
 *
 * The plugin does not import the full Cordis Context. It declares only the
 * surface it calls, reads optional services through the single typed
 * `readService` accessor, and keeps host types behind `import type`.
 *
 * @module dsh-self-improvement/types
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
/** One severity method on a named logger. */
export interface LoggerLike {
    info?(message: string): void;
    warn?(message: string): void;
    error?(message: string): void;
    debug?(message: string): void;
}
/** Callable logger factory the host exposes as `ctx.logger`. */
export interface LoggerFactory extends LoggerLike {
    (name: string): LoggerLike;
}
/** A tool registration handed to the host tool registry. */
export interface ToolRegistration {
    readonly name: string;
}
/** Tool registry surface the plugin mounts its tools on. */
export interface ToolRegistryLike {
    register(tool: ToolRegistration): (() => void) | void;
}
/** Route registration surface used for the panel HTTP prefix. */
export interface WebServerLike {
    register(route: {
        kind: 'exact' | 'prefix';
        path: string;
        handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>;
    }): (() => void) | void;
}
/** Narrow Cordis surface of `apply(ctx, rawConfig)`. */
export interface PluginContext {
    readonly tools?: ToolRegistryLike;
    readonly webServer?: WebServerLike;
    get?(name: string): unknown;
    on?(event: string, listener: (...args: unknown[]) => unknown): unknown;
    effect?(callback: () => unknown, label?: string): unknown;
    inject?(deps: readonly string[], callback?: (scope: PluginContext) => void): unknown;
    logger?: LoggerFactory;
    readonly skills?: {
        registerProvider?(provider: unknown): unknown;
        [key: string]: unknown;
    };
}
/**
 * Read one optional host service from the narrow plugin context.
 *
 * This is the single boundary where `unknown` becomes a service type; call
 * sites keep a nullish check and never cast inline.
 */
export declare function readService<T>(ctx: PluginContext, name: string): T | undefined;
/** One parsed store block: fields and sections as rendered on disk. */
export interface ParsedBlock {
    id: string;
    type: string;
    fields: Record<string, string>;
    sections: Record<string, string>;
    extra: string[];
    raw: string;
    malformed?: boolean;
}
/** The flat row the search and panel return for one entry. */
export interface EntryRow {
    id: string;
    type: string;
    memory: string;
    file: string;
    logged: string;
    status: string;
    priority: string;
    area: string;
    scope: string;
    pattern: string;
    count: number;
    tasks: number;
    first: string;
    last: string;
    source: string;
    quote: string;
    session: string;
    seeAlso: string;
    supersedes: string;
    related: string;
    tags: string;
    state: string;
    target: string;
    path: string;
    paths: string;
    check: string;
    review: string;
    verdict: string;
    judged: string;
    judgement: string;
    confidence: string;
    judge: string;
    decidedBy: string;
    summary: string;
    details: string;
    action: string;
    resolution: string;
    judgeReason: string;
}
/** A row plus the raw block text, as `store.get` returns it. */
export type StoreEntry = EntryRow & {
    raw: string;
};
/** Input accepted by `store.log`; unknown keys are ignored by the store. */
export interface LogInput {
    type?: string;
    pattern?: string;
    summary?: string;
    details?: string;
    action?: string;
    area?: string;
    memory?: string;
    priority?: string;
    quote?: string;
    session?: string;
    tags?: string;
    related?: string;
    scope?: string;
    paths?: string;
    seeAlso?: string;
    source?: string;
    evidence?: string;
    [key: string]: unknown;
}
/** Result of `store.log`. */
export interface LogResult {
    entry: ParsedBlock;
    created: boolean;
    promotion: ParsedBlock | undefined;
}
/** Patch accepted by `store.update`: flat fields and/or prose sections. */
export interface EntryPatch {
    status?: string;
    priority?: string;
    area?: string;
    memory?: string;
    state?: string;
    verdict?: string;
    check?: string;
    target?: string;
    path?: string;
    paths?: string;
    review?: string;
    judged?: string;
    judgement?: string;
    confidence?: string;
    judge?: string;
    decidedBy?: string;
    decided?: string;
    resolution?: string;
    summary?: string;
    details?: string;
    action?: string;
    quote?: string;
    session?: string;
    tags?: string;
    pattern?: string;
    fields?: Record<string, string>;
    sections?: Record<string, string>;
    [key: string]: unknown;
}
/** Proposal accepted by `store.proposePromotion`. */
export interface ProposalInput {
    target: string;
    rule: string;
    snippet: string;
    paths?: string;
    check?: string;
    details?: string;
    [key: string]: unknown;
}
/** Result of `store.mergeEntries`. */
export interface MergeResult {
    canonical: string;
    ids: string[];
    count: number;
    tasks: number;
    first: string;
    last: string;
    tags: string[];
    related: string[];
    supersedes: string[];
}
/** Search query accepted by `store.search`. */
export interface SearchQuery {
    query?: string;
    kind?: string;
    type?: string;
    memory?: string;
    status?: string;
    pattern?: string;
    area?: string;
    state?: string;
    judgement?: string;
    verdict?: string;
    dueReview?: boolean;
    limit?: number | string;
    offset?: number | string;
    [key: string]: unknown;
}
/** Promotion threshold the store enforces when sightings repeat. */
export interface PromotionThreshold {
    minCount: number;
    minTasks: number;
    windowDays: number;
    reviewAfterDays: number;
}
/** Size limits enforced on every store write. */
export interface StoreLimits {
    maxEntryChars: number;
    maxFileBytes: number;
}
/** Counters returned by `store.stats`. */
export interface StoreStats {
    dir: string;
    total: number;
    entriesTotal: number;
    byType: Record<string, number>;
    byStatus: Record<string, number>;
    byArea: Record<string, number>;
    byMemory: {
        lesson: number;
        directive: number;
        failure: number;
        profile: number;
    };
    files: {
        name: string;
        entries: number;
        bytes: number;
    }[];
    patterns: {
        pattern: string;
        count: number;
        tasks: number;
        entries: string[];
    }[];
    promotions: {
        total: number;
        due: number;
        byVerdict: {
            helped: number;
            neutral: number;
            hurt: number;
        };
        byState: Record<string, number>;
    };
    threshold: PromotionThreshold;
    limits: StoreLimits;
    lastWrite: string;
}
/** Options accepted by `openStore`. */
export interface OpenStoreOptions {
    dir: string;
    limits?: Partial<StoreLimits>;
    promotion?: Partial<PromotionThreshold>;
    redact?: (text: string) => string;
    logger?: LoggerLike;
    [key: string]: unknown;
}
/** Store surface every other module consumes. */
export interface StoreLike {
    readonly dir: string;
    readonly paths: Record<string, string>;
    ensure(): void;
    refresh(): void;
    log(input: LogInput): LogResult;
    update(id: string, patch: EntryPatch): ParsedBlock;
    updateMany(patches: {
        id: string;
        patch: EntryPatch;
    }[]): ParsedBlock[];
    remove(id: string): unknown;
    get(id: string): StoreEntry | undefined;
    search(query?: SearchQuery): {
        total: number;
        entries: EntryRow[];
    };
    stats(): StoreStats;
    approved(): EntryRow[];
    promotionFor(pattern: string): ParsedBlock | undefined;
    proposePromotion(id: string, proposal: ProposalInput): ParsedBlock;
    mergeEntries(canonicalId: string, ids: string[]): MergeResult;
    createPromotion(id: string): ParsedBlock | undefined;
    raw(kind: string): string;
}
/** Capture block of the configuration schema. */
export interface CaptureConfig {
    enabled: boolean;
    nudge: boolean;
    skipPresets: string[];
    maxPerTurn: number;
    maxPerSession: number;
    cooldownTurns: number;
    ignoreTools: string[];
    skipAgentInstructions: boolean;
    repeatThreshold: number;
    patterns: {
        correction: string[];
        capability: string[];
    };
}
/** Parallel investigation block. */
export interface InvestigateConfig {
    enabled: boolean;
    threshold: number;
    maxPerSession: number;
    timeoutMs: number;
    provider: string;
    model: string;
}
/** Promotion block of the schema. */
export interface PromotionConfig {
    mode: string;
    minCount: number;
    minTasks: number;
    windowDays: number;
    reviewAfterDays: number;
    autoApply: boolean;
    maxPerRun: number;
    agentsFile: string;
}
/** dsh-ruleset bridge block. */
export interface RulesetConfig {
    enabled: boolean;
    autoExport: boolean;
    exportOnlyChecked: boolean;
    remindAfterChange: boolean;
    auditWindowHours: number;
}
/** Accepted-rule review block. */
export interface ReviewConfig {
    enabled: boolean;
    maxPerRun: number;
    includeSkill: boolean;
    autoApply: boolean;
    staleDays: number;
    notifyDue: boolean;
}
/** Judge block of the schema. */
export interface JudgeConfig {
    enabled: boolean;
    maxEntriesPerRun: number;
    maxOutputTokens: number;
    timeoutMs: number;
    maxAgentsChars: number;
    minConfidenceToApply: number;
}
/** Session journaling block of the schema. */
export interface JournalConfig {
    enabled: boolean;
    idleMinutes: number;
    maxParagraphs: number;
    consolidateEvery: number;
}
/** Effective plugin configuration after schema defaults and unwrapping. */
export interface ConfigShape {
    language: string;
    dataDir: string;
    exposeSkill: boolean;
    capture: CaptureConfig;
    investigate: InvestigateConfig;
    redact: {
        enabled: boolean;
        patterns: string[];
    };
    limits: StoreLimits;
    promotion: PromotionConfig;
    recall: {
        enabled: boolean;
        maxItems: number;
        maxChars: number;
        minScore: number;
        skipPromoted: boolean;
        maxSessionChars: number;
    };
    consolidate: {
        threshold: number;
        maxClusters: number;
    };
    scoped: {
        enabled: boolean;
        maxRules: number;
        maxChars: number;
    };
    ruleset: RulesetConfig;
    review: ReviewConfig;
    autoResolve: {
        enabled: boolean;
        afterDays: number;
    };
    journal: JournalConfig;
    judge: JudgeConfig;
    panel: {
        refreshSeconds: number;
    };
}
