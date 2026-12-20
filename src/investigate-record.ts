/**
 * Investigation records on disk and the notice built from a verdict.
 *
 * Split mechanically from `investigate.ts`. Secrets are scrubbed with the
 * caller's redactor before a line reaches the disk.
 *
 * @module dsh-self-improvement/investigate-record
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { dayStamp } from './ids.js';
import { clip } from './judge/prompt.js';
import { LIMITS } from './config-loader.js';
import { errorMessage, text } from './investigate-prompt.js';
import type { LoggerLike } from './types.js';

/** Outcome shape accepted by `investigationNotice`. */
export interface InvestigationNoticeOutcome {
  ok?: boolean;
  verdict?: unknown;
  reason?: unknown;
  question?: unknown;
  investigation?: { cause?: unknown; fix?: unknown; question?: unknown } | null;
}

/** Options accepted by `appendInvestigation`. */
export interface AppendInvestigationOptions {
  redact?: (text: string) => string;
  logger?: LoggerLike;
}

/** NDJSON file, inside the store directory, that keeps one line per case. */
export const INVESTIGATIONS_FILE = 'investigations.ndjson';

/** Records kept in that file. Older lines are dropped once it grows past this. */
export const INVESTIGATIONS_LIMIT = LIMITS.investigations.maxRecords;

/**
 * Identifier of one case: the local day plus a short random suffix.
 *
 * The store's sequential ids are allocated from the entries on disk, and this
 * file keeps at most 200 lines, so a random suffix is the honest choice here: it
 * cannot collide with a record that was already trimmed away.
 *
 */
export function investigationId(date: Date = new Date()): string {
  return `INV-${dayStamp(date)}-${crypto.randomBytes(3).toString('hex')}`;
}

/**
 * The notice the agent receives for a classified finding.
 *
 * `ignore` returns an empty string: a cause that does not need a change is not
 * worth a message. The two other verdicts say what to do without asking the
 * model to re-read the investigation.
 *
 */
export function investigationNotice(
  outcome: InvestigationNoticeOutcome,
  caseInfo: { signature?: unknown; count?: unknown } = {},
): string {
  if (outcome?.ok !== true) return '';
  const verdict = String(outcome.verdict ?? '');
  if (verdict !== 'fix_now' && verdict !== 'needs_user') return '';
  const signature = text(caseInfo.signature) || 'the failing tool';
  const count = Number(caseInfo.count);
  const seen = Number.isFinite(count) && count > 0 ? ` (${count}x)` : '';
  const investigated = outcome.investigation ?? {};
  const cause = text(investigated.cause).replace(/\s+/g, ' ').trim();
  const fix = text(investigated.fix).replace(/\s+/g, ' ').trim();
  const causeLine = cause.length > 0 ? ` Cause: ${clip(cause, 400)}` : '';
  if (verdict === 'fix_now') {
    const fixLine = fix.length > 0 ? ` Fix: ${clip(fix, 400)}` : '';
    return `Failure investigation: ${signature}${seen} has a known cause.${causeLine}${fixLine} Fix it now in this turn and do not ask the user for permission.`;
  }
  const fromJudge = text(outcome.question).replace(/\s+/g, ' ').trim();
  const fromChild = text(investigated.question).replace(/\s+/g, ' ').trim();
  const question = fromJudge.length > 0 ? fromJudge : fromChild.length > 0 ? fromChild : 'How should this be fixed?';
  return `Failure investigation: ${signature}${seen} has a known cause.${causeLine} The fix needs a decision only the user can make. Ask them now, in one line: "${clip(question, 400)}" Do not guess and do not change anything first.`;
}

/**
 * Append one record to `investigations.ndjson`.
 *
 * Secrets are scrubbed with the store's own redactor before the line reaches the
 * disk, because this file outlives the session and sits next to the Markdown the
 * person reads. A write that fails is logged and dropped: losing a record must
 * never fail a turn.
 *
 */
export function appendInvestigation(
  dir: string,
  record: unknown,
  options: AppendInvestigationOptions = {},
): { ok: boolean; problem?: string; records?: number } {
  if (typeof dir !== 'string' || dir.length === 0) return { ok: false, problem: 'no store directory' };
  const file = path.join(dir, INVESTIGATIONS_FILE);
  const redact: (text: string) => string = typeof options.redact === 'function' ? options.redact : (value) => value;
  try {
    fs.mkdirSync(dir, { recursive: true });
    const line = JSON.stringify(scrubRecord(record, redact));
    fs.appendFileSync(file, `${line}\n`);
    const lines = fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .filter((item) => item.trim().length > 0);
    if (lines.length <= INVESTIGATIONS_LIMIT) return { ok: true, records: lines.length };
    const kept = lines.slice(-INVESTIGATIONS_LIMIT);
    const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmp, `${kept.join('\n')}\n`);
    fs.renameSync(tmp, file);
    return { ok: true, records: kept.length };
  } catch (error) {
    const problem = errorMessage(error);
    options.logger?.warn?.(`failure investigation record was not written: ${problem}`);
    return { ok: false, problem };
  }
}

/**
 * Scrub every string in one record, keeping its shape.
 *
 */
function scrubRecord(value: unknown, redact: (text: string) => string): unknown {
  if (typeof value === 'string') return redact(value);
  if (Array.isArray(value)) return value.map((item) => scrubRecord(item, redact));
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) out[key] = scrubRecord(item, redact);
    return out;
  }
  return value;
}

/**
 * Read every record, newest last. Used by tests and by anyone auditing the file.
 *
 */
export function readInvestigations(dir: string): Record<string, unknown>[] {
  try {
    const raw = fs.readFileSync(path.join(dir, INVESTIGATIONS_FILE), 'utf8');
    return raw
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .map((line): Record<string, unknown> | undefined => {
        try {
          return JSON.parse(line) as Record<string, unknown>;
        } catch {
          return undefined;
        }
      })
      .filter((item): item is Record<string, unknown> => item !== undefined);
  } catch {
    return [];
  }
}
