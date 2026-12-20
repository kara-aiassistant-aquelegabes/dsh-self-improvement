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
import type { InvestigationCaseInput, InvestigationFinding, SubagentResultLike } from './investigate-prompt.js';
import type { LoggerLike } from './types.js';
export { buildInvestigationPrompt, outputText, parseInvestigation, RECENT_CALLS, untilDeadline } from './investigate-prompt.js';
export type { InvestigationCaseInput, InvestigationFinding, ParseInvestigationResult, RecentToolCall, SubagentOutputBlock, SubagentResultLike } from './investigate-prompt.js';
export { appendInvestigation, INVESTIGATIONS_FILE, INVESTIGATIONS_LIMIT, investigationId, investigationNotice, readInvestigations } from './investigate-record.js';
export type { AppendInvestigationOptions, InvestigationNoticeOutcome } from './investigate-record.js';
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
