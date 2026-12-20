/**
 * The fast judge: four questions a classifier can answer, and the rules that
 * turn those answers into a verdict.
 *
 * The point of this stage is to settle the obvious cases without generating a
 * token: noise, duplicates and clean lessons that are not ready for a rule.
 * Promotion is never settled here, because a rule is text and this stage does
 * not write text.
 *
 * @module dsh-self-improvement/judge/questions
 */
import type { PatternSummary, PromptEntry } from './prompt.js';
import type { EntryRow } from '../types.js';
/** One typed question in the shape the decision endpoint accepts. */
export interface FastQuestionSpec {
    type: string;
    instructions: string;
    criteria: Record<string, string>;
}
/** Context accepted by `buildFastState`. */
export interface FastStateContext {
    agentsExcerpt?: string;
    patterns?: PatternSummary[];
    maxChars?: number;
    maxAgentsChars?: number;
}
/** One normalized choice answer. */
export interface ChoiceAnswer {
    choice: string;
    confidence: number;
}
/** Result of `composeVerdict`. */
export interface ComposedVerdict {
    verdict: string;
    confidence: number;
    decisive: string | undefined;
    missing: string[];
}
/** The four typed questions, in the shape the decision endpoint accepts. */
export declare const FAST_QUESTIONS: Record<string, FastQuestionSpec>;
/**
 * The state the classifier reads.
 *
 */
export declare function buildFastState(entry: PromptEntry | EntryRow, context?: FastStateContext): string;
/**
 * Turn the classifier's answers into a verdict.
 *
 * Rules run in order and the first one that fires wins, so a duplicate is a
 * duplicate even when the entry is otherwise well written.
 *
 */
export declare function composeVerdict(answers: Record<string, unknown> | undefined | null): ComposedVerdict;
