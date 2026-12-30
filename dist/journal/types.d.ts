/**
 * Shapes shared by the session journaling Host modules.
 *
 * A journal is a small, immutable record of one idle interaction window. It is
 * separate from the learning store: journals keep categories and indicator
 * answers, while learnings keep patterns and promotion lifecycle.
 *
 * @module dsh-self-improvement/journal/types
 */
/** One indicator question configured for a category. */
export interface JournalIndicator {
    id: string;
    question: string;
}
/** One journaling category and its indicator questions. */
export interface JournalCategory {
    id: string;
    name: string;
    description?: string;
    indicators: JournalIndicator[];
}
/** The editable category list stored in `journal-categories.json`. */
export interface JournalConfigFile {
    version: 1;
    categories: JournalCategory[];
}
/** Input category accepted by the validator; ids are derived when omitted. */
export interface JournalCategoryInput {
    id?: string;
    name?: unknown;
    description?: unknown;
    indicators?: {
        id?: unknown;
        question?: unknown;
    }[];
}
/** Result of reading and validating `journal-categories.json`. */
export interface JournalConfigRead {
    config: JournalConfigFile;
    problem?: string;
    source: 'file' | 'defaults';
}
/** Result of validating a category list. */
export type JournalConfigValidation = {
    ok: true;
    value: JournalConfigFile;
} | {
    ok: false;
    problem: string;
};
/** One indicator answer stored with a journal category snapshot. */
export interface JournalIndicatorAnswer {
    id: string;
    question: string;
    answer: string;
}
/** One category section inside a journal entry. */
export interface JournalCategoryEntry {
    id: string;
    name: string;
    paragraphs: string[];
    indicators: JournalIndicatorAnswer[];
}
/** Journal lifecycle states. `consolidated` is set by a consolidation run. */
export type JournalStatus = 'journaled' | 'consolidated' | 'skipped-private';
/** Reference from a journal to the consolidation run that consumed it. */
export interface JournalConsolidationRef {
    id: string;
    at: string;
}
/** One journal entry, as stored in `journal/<id>.json`. */
export interface JournalEntry {
    id: string;
    title: string;
    slug: string;
    createdAt: string;
    session: string;
    cwd?: string;
    turns: {
        first?: number;
        last?: number;
    };
    status: JournalStatus;
    transcriptTruncated?: boolean;
    categories: JournalCategoryEntry[];
    consolidation: JournalConsolidationRef | null;
    model?: string;
    skipReason?: string;
}
/** Input used to append one new journal entry. */
export interface AppendJournalInput {
    title: string;
    slug: string;
    session: string;
    cwd?: string;
    turns: {
        first?: number;
        last?: number;
    };
    categories: JournalCategoryEntry[];
    transcriptTruncated?: boolean;
    model?: string;
    status?: JournalStatus;
    skipReason?: string;
}
/** One event retained in a pending session buffer. */
export interface PendingJournalEvent {
    kind: 'user' | 'assistant' | 'tool' | 'tool-error';
    turn?: number;
    at: number;
    text?: string;
    name?: string;
    arguments?: string;
    callId?: string;
}
/** Lifecycle phase of one session's journal timer. */
export type JournalTimerPhase = 'idle' | 'scheduled' | 'running' | 'retrying' | 'failed';
/** Per-session timer snapshot returned to the composer. */
export interface JournalTimerState {
    enabled: boolean;
    phase: JournalTimerPhase;
    idleMinutes: number;
    dueAt?: number;
    remainingMs?: number;
    attempts?: number;
    lastError?: string;
}
/** A session interaction window waiting for the idle timer. */
export interface PendingJournal {
    sessionId: string;
    cwd?: string;
    agentPreset?: string;
    createdAt: number;
    lastActivityAt: number;
    turns: {
        first?: number;
        last?: number;
    };
    events: PendingJournalEvent[];
    truncated: boolean;
    attempts: number;
    nextAttemptAt?: number;
    deferUntil?: number;
    lastError?: string;
}
/** Contents of `journal-pending.json`. */
export interface PendingJournalFile {
    version: 1;
    sessions: Record<string, PendingJournal>;
}
/** One learning produced by a consolidation run. */
export interface ConsolidationLearning {
    type: string;
    pattern: string;
    summary: string;
    details: string;
    action: string;
    memory: string;
    area: string;
    priority: string;
    journalIds: string[];
}
/** One behavior rule produced by a consolidation run. */
export interface ConsolidationRule {
    pattern: string;
    rule: string;
    note?: string;
}
/** Parsed consolidation answer. */
export interface ConsolidationAnswer {
    learnings: ConsolidationLearning[];
    rules: ConsolidationRule[];
}
/** One recorded consolidation run. */
export interface ConsolidationRun {
    id: string;
    startedAt: string;
    finishedAt: string;
    journalIds: string[];
    learningIds: string[];
    promotions: {
        id?: string;
        state: string;
        problem?: string;
    }[];
    model?: string;
    error?: string;
}
/** One promotion action recorded inside a consolidation run. */
export interface ConsolidationPromotionResult {
    id?: string;
    state: string;
    problem?: string;
}
/** Journal counters exposed to the panel route and summary. */
export interface JournalStats {
    total: number;
    unconsolidated: number;
}
/** Paginated journal list returned by the route. */
export interface JournalList {
    total: number;
    entries: JournalEntry[];
}
/** Validation failure for a generated journal answer. */
export interface JournalAnswerProblem {
    problem: string;
}
/** Parsed journal answer before the store assigns an id. */
export interface JournalAnswer {
    title: string;
    slug: string;
    categories: JournalCategoryEntry[];
}
