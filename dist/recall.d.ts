/**
 * Recall: the few lessons worth putting in front of the agent right now.
 *
 * The store is useful only when the agent reads it. `learning_search` still
 * exists for a deliberate lookup, but the common case is a task that resembles
 * something already learned. This module scores the store against the current
 * workspace and the latest user message, then renders a small, stable block for
 * the system prompt.
 *
 * It is lexical and local on purpose: no model call, no network, no embedding
 * index. The bar is a score, a cap and a budget; a weak match renders nothing.
 *
 * @module dsh-self-improvement/recall
 */
import type { ConfigShape, StoreLike } from './types.js';
/** One lesson selected for recall, with the memory role it was logged under. */
export interface SelectedLesson {
    id: string;
    pattern: string;
    rule: string;
    score: number;
    memory: string;
}
/** Options of `selectLessons`. */
export interface SelectLessonsOptions {
    store: StoreLike;
    config: Partial<ConfigShape>;
    cwd?: string;
    query?: string;
    markers?: string[];
}
/** Result of `selectLessons`: the chosen lessons and the rendered block. */
export interface SelectLessonsResult {
    items: SelectedLesson[];
    text: string;
}
/** The part of the system-prompt context `recallText` reads. */
export interface RecallContext {
    agent?: {
        session?: {
            id?: unknown;
            cwd?: unknown;
            header?: {
                cwd?: unknown;
            };
        };
    };
}
/** Per-session state `recallText` reads the latest user text from. */
export interface RecallSessionState {
    lastUserText?: unknown;
}
/** Options of `recallText`. */
export interface RecallTextOptions {
    store: StoreLike;
    config: Partial<ConfigShape>;
    context: RecallContext;
    stateOf: (id: string) => RecallSessionState | undefined;
}
/** The signal words of a text: length at least three, minus stopwords. */
export declare function tokens(value: string): string[];
/**
 * Select the lessons to show.
 */
export declare function selectLessons({ store, config, cwd, query, markers }: SelectLessonsOptions): SelectLessonsResult;
/**
 * Render the system-prompt section for one request.
 *
 * The context is the system prompt context; `context.agent.session`.
 */
export declare function recallText({ store, config, context, stateOf }: RecallTextOptions): string;
