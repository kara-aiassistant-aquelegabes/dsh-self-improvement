/**
 * Parallel investigation of a repeated tool failure.
 *
 * The capture listener already counts failures of the same signature. Past a
 * threshold this module starts one child agent to look for the root cause, asks
 * the text judge to classify the finding, and hands the verdict back to the
 * caller, which delivers it through the notice queue. Nothing here blocks the
 * session event handler: the whole case runs in the background, owns its own
 * deadline, and reports a failure instead of throwing.
 *
 * The child runs read-only by instruction: it reads the workspace and answers
 * one JSON object. A child started on the plugin's own initiative must not
 * write, install or reach the network, so the prompt forbids all three, on top
 * of the harness permission policy the child inherits.
 *
 * @module dsh-self-improvement/investigate
 */
import type { LoggerLike } from './types.js';
/** Model override sent to the child agent. Only non-empty fields are present. */
export interface InvestigationAgentOptions {
    provider?: string;
    model?: string;
}
/** The `investigate` configuration fields this module reads. */
export interface InvestigateBlockLike {
    provider?: unknown;
    model?: unknown;
    timeoutMs?: unknown;
}
/** One recent tool call remembered for the prompt. */
export interface RecentToolCall {
    name?: unknown;
    arguments?: unknown;
}
/** Input accepted by `buildInvestigationPrompt` and threaded through a case. */
export interface InvestigationCaseInput {
    tool?: string;
    signature?: string;
    failure?: string;
    userText?: string;
    cwd?: string;
    storePath?: string;
    count?: number | string;
    calls?: RecentToolCall[];
}
/** The child's parsed finding. */
export interface InvestigationFinding {
    cause: string;
    evidence: string[];
    fix: string;
    needs_user: boolean;
    question: string;
}
/** Result of `parseInvestigation`. */
export type ParseInvestigationResult = {
    ok: true;
    value: InvestigationFinding;
} | {
    ok: false;
    problem: string;
    raw?: string;
};
/** One text block of a subagent result. Host boundary shape. */
export interface SubagentOutputBlock {
    type?: unknown;
    text?: unknown;
}
/** Result a finished investigation child returns. Host boundary shape. */
export interface SubagentResultLike {
    output?: unknown;
    stopReason?: unknown;
    diagnostic?: unknown;
}
/** A started child activation. Host boundary shape. */
export interface SubagentActivationLike {
    childId?: string;
    result: Promise<SubagentResultLike>;
    dispose?: () => Promise<void> | void;
}
/** Request handed to `subagents.startActivation`. Host boundary shape. */
export interface StartActivationRequest {
    provider: string;
    label: string;
    agentOptions?: InvestigationAgentOptions;
    prompt: {
        type: string;
        text: string;
    }[];
    parent: unknown;
    signal: AbortSignal;
    delivery: string;
}
/** The harness `subagents` service surface this module calls. Host boundary. */
export interface SubagentsServiceLike {
    startActivation(request: StartActivationRequest): Promise<SubagentActivationLike>;
}
/** The harness `agents` registry surface this module calls. Host boundary. */
export interface AgentRegistryLike {
    get?(sessionId: string): unknown;
}
/** Request handed to the judge's investigation classifier. */
export interface JudgeInvestigationRequest {
    provider?: string;
    model?: string;
    sessionId?: string;
    investigation?: string;
    case?: InvestigationCaseInput;
}
/** Result of the judge's investigation classifier. */
export interface JudgeInvestigationResult {
    ok: boolean;
    verdict?: string;
    confidence?: number;
    reason?: string;
    question?: string;
    model?: string;
    problem?: string;
}
/** The judge surface `runInvestigation` needs. Host boundary. */
export interface InvestigationJudgeLike {
    judgeInvestigation?(request: JudgeInvestigationRequest): Promise<JudgeInvestigationResult>;
}
/** Options accepted by `runInvestigation`. */
export interface RunInvestigationOptions {
    investigate?: InvestigateBlockLike;
    subagents?: SubagentsServiceLike;
    agents?: AgentRegistryLike;
    sessionId: string;
    judge?: InvestigationJudgeLike;
    case?: InvestigationCaseInput;
    onChild?: (childId: string) => void;
    logger?: LoggerLike;
}
/** Result of `runInvestigation`. Every outcome is an ordinary value. */
export interface RunInvestigationResult {
    ok: boolean;
    skipped?: string;
    problem?: string;
    started?: boolean;
    reason?: string;
    childId?: string;
    investigation?: InvestigationFinding;
    answer?: string;
    verdict?: string;
    confidence?: number;
    question?: string;
    model?: string;
}
/** Outcome shape accepted by `investigationNotice`. */
export interface InvestigationNoticeOutcome {
    ok?: boolean;
    verdict?: unknown;
    reason?: unknown;
    question?: unknown;
    investigation?: {
        cause?: unknown;
        fix?: unknown;
        question?: unknown;
    } | null;
}
/** Options accepted by `appendInvestigation`. */
export interface AppendInvestigationOptions {
    redact?: (text: string) => string;
    logger?: LoggerLike;
}
/** NDJSON file, inside the store directory, that keeps one line per case. */
export declare const INVESTIGATIONS_FILE = "investigations.ndjson";
/** Records kept in that file. Older lines are dropped once it grows past this. */
export declare const INVESTIGATIONS_LIMIT: number;
/** Delegation provider and label every investigation child is started with. */
export declare const SPAWN_PROVIDER = "spawn";
export declare const SPAWN_LABEL = "failure-investigation";
/** Deadline used when the configuration says nothing usable. */
export declare const DEFAULT_TIMEOUT_MS = 120000;
/**
 * Model override for the child agent, from the `investigate` block.
 *
 * A provider and a model name the route the investigation itself runs on; an
 * empty pair keeps the parent's model. Only non-empty fields are sent, so one
 * side can be selected and the other inherited.
 *
 */
export declare function investigationAgentOptions(investigate?: InvestigateBlockLike): InvestigationAgentOptions | undefined;
/** Tool calls remembered per session for the prompt. */
export declare const RECENT_CALLS: number;
/**
 * Identifier of one case: the local day plus a short random suffix.
 *
 * The store's sequential ids are allocated from the entries on disk, and this
 * file keeps at most 200 lines, so a random suffix is the honest choice here: it
 * cannot collide with a record that was already trimmed away.
 *
 */
export declare function investigationId(date?: Date): string;
/**
 * The prompt the child agent receives.
 *
 * Everything the child needs to work without asking: what failed, how often,
 * where, what the user last asked, and which calls led there. It also carries
 * the read-only rules and the answer contract, because those are part of the
 * task and not part of the persona.
 *
 */
export declare function buildInvestigationPrompt(input?: InvestigationCaseInput): string;
/**
 * Parse the child's answer.
 *
 * Tolerant about packaging and strict about the fields, the same way the judge
 * parser is: a cause is required, and `needs_user` has to be a boolean. A
 * report without a cause is not a finding.
 *
 */
export declare function parseInvestigation(text: unknown): ParseInvestigationResult;
/**
 * Await a promise for at most `ms`, resolving with a reason instead of throwing.
 *
 * A child that never answers must not keep a case alive for the whole process,
 * and the caller of `startActivation` cannot cancel an activation that has not
 * been published yet by any other means than its signal.
 *
 */
export declare function untilDeadline<T>(promise: Promise<T>, ms: number): Promise<{
    ok: true;
    value: T;
} | {
    ok: false;
    reason: string;
}>;
/**
 * Visible text of one subagent result.
 *
 */
export declare function outputText(result: SubagentResultLike | undefined | null): string;
/**
 * One investigation, from spawn to verdict, with its own deadline.
 *
 * Returns a result object in every case: a missing service, a missing live
 * parent, a spawn failure, a timeout and a failed judge are all ordinary
 * outcomes here, because the caller has to keep the session working and fall
 * back to the nudge it already had.
 *
 */
export declare function runInvestigation(options: RunInvestigationOptions): Promise<RunInvestigationResult>;
/**
 * The notice the agent receives for a classified finding.
 *
 * `ignore` returns an empty string: a cause that does not need a change is not
 * worth a message. The two other verdicts say what to do without asking the
 * model to re-read the investigation.
 *
 */
export declare function investigationNotice(outcome: InvestigationNoticeOutcome, caseInfo?: {
    signature?: unknown;
    count?: unknown;
}): string;
/**
 * Append one record to `investigations.ndjson`.
 *
 * Secrets are scrubbed with the store's own redactor before the line reaches the
 * disk, because this file outlives the session and sits next to the Markdown the
 * person reads. A write that fails is logged and dropped: losing a record must
 * never fail a turn.
 *
 */
export declare function appendInvestigation(dir: string, record: unknown, options?: AppendInvestigationOptions): {
    ok: boolean;
    problem?: string;
    records?: number;
};
/**
 * Read every record, newest last. Used by tests and by anyone auditing the file.
 *
 */
export declare function readInvestigations(dir: string): Record<string, unknown>[];
