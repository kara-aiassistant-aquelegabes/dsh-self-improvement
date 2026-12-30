/**
 * One journal generation attempt.
 *
 * The generator turns a pending session buffer into one validated journal
 * entry with a single one-shot model call. It never touches timers or pending
 * state; the capture owns retries and the engine owns serialization.
 *
 * @module dsh-self-improvement/journal/generate
 */

import { LIMITS } from '../config-loader.js';
import { matchesMarker } from '../judge/clamp.js';
import { askJudgeModel } from '../judge/llm.js';
import { readJudgeConfig } from '../judge/settings.js';
import { readJournalConfig } from './config.js';
import { buildJournalUserMessage, parseJournalAnswer, JOURNAL_SYSTEM_PROMPT } from './prompt.js';
import type { ConfigShape, LoggerLike } from '../types.js';
import type { JudgeLlmService } from '../judge/llm.js';
import type { JournalEntry, JournalStatus, PendingJournal } from './types.js';
import type { JournalStore } from './store.js';

/** One resolved model route for journaling. */
export interface JournalModel {
  provider: string;
  id: string;
  reasoningEffort?: string;
}

/** Result of one journal generation attempt. */
export interface JournalRunResult {
  ok: boolean;
  aborted?: boolean;
  error?: string;
  entry?: JournalEntry;
}

/** Dependencies accepted by `createJournalGenerator`. */
export interface JournalGeneratorDeps {
  journalStore: JournalStore;
  configOf: () => ConfigShape;
  dataDir: string;
  modelOf: () => JournalModel | undefined;
  llmOf: () => JudgeLlmService | undefined;
  scrub?: (text: string) => string;
  logger?: LoggerLike;
}

/** Reader for one journal generation attempt. */
export interface JournalGenerator {
  generate(pending: PendingJournal, signal: AbortSignal): Promise<JournalRunResult>;
}

/** Readable transcript of a pending buffer for the model prompt. */
export function formatTranscript(pending: PendingJournal): string {
  const lines: string[] = [];
  if (pending.truncated === true) lines.push('[earlier events truncated]');
  for (const event of pending.events) {
    const turn = event.turn === undefined ? '' : ` (turn ${event.turn})`;
    if (event.kind === 'user') lines.push(`USER${turn}: ${event.text ?? ''}`);
    else if (event.kind === 'assistant') lines.push(`ASSISTANT${turn}: ${event.text ?? ''}`);
    else if (event.kind === 'tool') lines.push(`TOOL CALL${turn}: ${event.name ?? 'tool'} ${event.arguments ?? ''}`.trim());
    else lines.push(`TOOL ERROR${turn}: ${event.name ?? 'tool'}: ${event.text ?? ''}`.trim());
  }
  return lines.join('\n');
}

/** First line of a thrown value, or the generic failure. */
function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Create the journal generator. */
export function createJournalGenerator(deps: JournalGeneratorDeps): JournalGenerator {
  const { journalStore, configOf, dataDir, logger } = deps;
  const scrub = deps.scrub ?? ((text: string) => text);

  /** Privacy markers and guard from the judge working config. */
  function privacy(): { guard: boolean; markers: string[] } {
    try {
      const { config } = readJudgeConfig(dataDir);
      return {
        guard: config.privacy?.guard !== false,
        markers: Array.isArray(config.privacy?.markers) ? config.privacy.markers : [],
      };
    } catch {
      return { guard: true, markers: [] };
    }
  }

  /** Idle result for a skipped private interaction. */
  function privacySkip(pending: PendingJournal, reason: string): JournalRunResult {
    try {
      const entry = journalStore.append({
        title: 'Private session',
        slug: 'private-session',
        session: pending.sessionId,
        ...(pending.cwd !== undefined ? { cwd: pending.cwd } : {}),
        turns: pending.turns,
        categories: [],
        status: 'skipped-private',
        skipReason: reason,
      });
      return { ok: true, entry };
    } catch (error) {
      return { ok: false, error: errorText(error) };
    }
  }

  /** Generate and store one journal entry. */
  async function generate(pending: PendingJournal, signal: AbortSignal): Promise<JournalRunResult> {
    if (signal.aborted) return { ok: false, aborted: true };
    const transcript = scrub(formatTranscript(pending));
    if (transcript.trim().length === 0) return { ok: false, error: 'the pending interaction has no content' };
    const guard = privacy();
    if (guard.guard && matchesMarker(transcript, guard.markers)) {
      return privacySkip(pending, 'private marker: not sent to any model');
    }

    const model = deps.modelOf();
    const llm = deps.llmOf();
    if (model === undefined || model.provider.length === 0 || model.id.length === 0) {
      return { ok: false, error: 'no journal model: choose a judge model or set a DSH default model' };
    }
    if (llm === undefined) return { ok: false, error: 'no model service is mounted in this composition' };

    const config = configOf();
    const journal = config.journal ?? { enabled: true, idleMinutes: 30, maxParagraphs: 7, consolidateEvery: 10 };
    const maxParagraphs = Math.max(1, Math.min(7, Number(journal.maxParagraphs ?? 7) || 7));
    const read = readJournalConfig(dataDir);
    if (read.problem !== undefined) logger?.warn?.(`journal config invalid, using defaults: ${read.problem}`);
    const user = buildJournalUserMessage({
      transcript,
      categories: read.config.categories,
      language: config.language ?? 'en',
      maxParagraphs,
    });

    let text: string;
    try {
      const answer = await askJudgeModel({
        llm,
        provider: model.provider,
        model: model.id,
        ...(model.reasoningEffort !== undefined ? { reasoningEffort: model.reasoningEffort } : {}),
        system: JOURNAL_SYSTEM_PROMPT,
        user,
        maxTokens: LIMITS.journal.maxOutputTokens,
        timeoutMs: LIMITS.journal.timeoutMs,
        sessionId: pending.sessionId,
        signal,
        purpose: 'self-improvement-journal',
      });
      text = answer.text;
    } catch (error) {
      if (signal.aborted || (error as { kind?: string } | null)?.kind === 'aborted') return { ok: false, aborted: true };
      logger?.warn?.(`journal generation failed: ${errorText(error)}`);
      return { ok: false, error: errorText(error).slice(0, 300) };
    }
    if (signal.aborted) return { ok: false, aborted: true };

    const parsed = parseJournalAnswer(text, read.config.categories, maxParagraphs);
    if (!parsed.ok) {
      logger?.warn?.(`journal answer rejected: ${parsed.problem}`);
      return { ok: false, error: `invalid journal answer: ${parsed.problem}` };
    }
    if (signal.aborted) return { ok: false, aborted: true };

    try {
      const entry = journalStore.append({
        title: parsed.value.title,
        slug: parsed.value.slug,
        session: pending.sessionId,
        ...(pending.cwd !== undefined ? { cwd: pending.cwd } : {}),
        turns: pending.turns,
        categories: parsed.value.categories,
        transcriptTruncated: pending.truncated,
        model: `${model.provider}/${model.id}`,
        status: 'journaled' as JournalStatus,
      });
      return { ok: true, entry };
    } catch (error) {
      logger?.warn?.(`journal could not be stored: ${errorText(error)}`);
      return { ok: false, error: errorText(error).slice(0, 300) };
    }
  }

  return { generate };
}
