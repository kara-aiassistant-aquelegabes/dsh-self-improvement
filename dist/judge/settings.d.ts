/**
 * `judge.json`: the working configuration of the judge.
 *
 * Model choice and prompt are edited in the panel, not on the Plugins page: the
 * model list is dynamic and the prompt is a textarea. The plugin settings keep
 * only the deployment switches and the numeric limits, so the two surfaces do
 * not fight over the same value.
 *
 * Reading is forgiving: a corrupt file falls back to defaults with a problem
 * string, because a broken judge configuration must not break the plugin.
 *
 * @module dsh-self-improvement/judge/config
 */
import { DEFAULT_PROMPT, TARGETS, VERDICTS } from './prompt.js';
/** One configured text judge: a provider and a model id. */
export interface JudgeModelConfig {
    provider: string;
    id: string;
}
/** The `fast` block of `judge.json`. */
export interface JudgeFastConfig {
    enabled: boolean;
    kind: string;
    baseURL: string;
    path: string;
    model: string;
    apiKeyEnv: string;
    credential: string;
    authHeader: string;
    authScheme: string;
    headers: Record<string, string>;
    timeoutMs: number;
}
/** The `escalation` block of `judge.json`. */
export interface JudgeEscalationConfig {
    applyAbove: number;
    escalateBelow: number;
    alwaysForPromote: boolean;
    escalateWhenUnsure: boolean;
}
/** The `privacy` block of `judge.json`. */
export interface JudgePrivacyConfig {
    guard: boolean;
    markers: string[];
}
/** The `auto` block of `judge.json`: automatic judgment and its budget. */
export interface JudgeAutoConfig {
    enabled: boolean;
    maxPerHour: number;
}
/** The whole `judge.json` configuration after validation. */
export interface JudgeFileConfig {
    version: number;
    fast: JudgeFastConfig;
    escalation: JudgeEscalationConfig;
    models: JudgeModelConfig[];
    prompt: string | null;
    privacy: JudgePrivacyConfig;
    auto: JudgeAutoConfig;
}
/** Result of `validateConfig` and `writeJudgeConfig`. */
export type ValidateConfigResult = {
    ok: true;
    value: JudgeFileConfig;
    config?: JudgeFileConfig;
} | {
    ok: false;
    problem: string;
};
/** Result of `readJudgeConfig`. */
export interface ReadJudgeConfigResult {
    config: JudgeFileConfig;
    problem?: string;
    source: 'file' | 'defaults';
}
export declare const JUDGE_FILE = "judge.json";
export declare const LOG_FILE = "judge-log.jsonl";
/** Fast-judge transports this build ships. */
export declare const FAST_KINDS: string[];
/** Longest prompt the panel accepts. */
export declare const PROMPT_MAX_CHARS = 20000;
/** Everything the judge reads when `judge.json` says nothing. */
export declare function defaultConfig(): JudgeFileConfig;
/**
 * Validate and normalize a whole judge configuration.
 */
export declare function validateConfig(input: unknown): ValidateConfigResult;
/**
 * Read `judge.json`, falling back to defaults when it is missing or broken.
 */
export declare function readJudgeConfig(dir: string): ReadJudgeConfigResult;
/**
 * Write the whole configuration, atomically, keeping one backup.
 */
export declare function writeJudgeConfig(dir: string, input: unknown): {
    ok: true;
    config: JudgeFileConfig;
} | {
    ok: false;
    problem: string;
};
/**
 * The prompt the judge actually uses: the user's text when there is one, the
 * built-in default otherwise.
 */
export declare function effectivePrompt(config: {
    prompt?: unknown;
} | null | undefined): string;
/**
 * Append one judgment line to the audit log, capping the file size.
 */
export declare function appendJudgeLog(dir: string, line: unknown): void;
export { DEFAULT_PROMPT, TARGETS, VERDICTS };
