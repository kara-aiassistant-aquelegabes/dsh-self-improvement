/**
 * Signal detection.
 *
 * The plugin watches the durable session log for three things a person would
 * call a lesson: the user correcting the agent, a tool failing, and the user
 * asking for a capability that does not exist. Detection is local and lexical:
 * no model call, no network, no cost. It is deliberately blunt, because the
 * nudge it triggers is cheap to ignore and expensive to get wrong.
 *
 * @module dsh-self-improvement/detect
 */

import crypto from 'node:crypto';

/** Compiled signal patterns, one list per signal kind. */
export interface CompiledPatterns {
  correction: RegExp[];
  capability: RegExp[];
}

/** Pattern lists as configured, before compilation. */
export interface PatternLists {
  correction?: string[];
  capability?: string[];
}

/** The message object `agent.steer` accepts. */
export interface SteerMessage {
  id: string;
  role: 'user';
  content: { type: 'text'; text: string }[];
  source: { kind: string; form: 'notice'; summary: string };
}

/** Narrow an unknown payload to a record, or an empty record. */
function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/** Text parts of a content block list, in order. */
function textParts(content: unknown): string[] {
  if (!Array.isArray(content)) return [];
  const parts: string[] = [];
  for (const block of content as unknown[]) {
    const record = asRecord(block);
    if (record.type === 'text' && typeof record.text === 'string') parts.push(record.text);
  }
  return parts;
}

/**
 * Compile the configured regular expressions once per mount.
 *
 * @param patterns - `{correction: string[], capability: string[]}`.
 * @returns compiled patterns per signal kind.
 */
export function compilePatterns(patterns: PatternLists | undefined | null): CompiledPatterns {
  const out: CompiledPatterns = { correction: [], capability: [] };
  for (const key of ['correction', 'capability'] as const) {
    for (const raw of patterns?.[key] ?? []) {
      if (typeof raw !== 'string' || raw.trim().length === 0) continue;
      try {
        out[key].push(new RegExp(raw, 'iu'));
      } catch {
        // A pattern the deployment broke is skipped, never fatal.
      }
    }
  }
  return out;
}

/**
 * Classify one piece of user text.
 *
 * @param text - the user text to classify.
 * @param compiled - compiled patterns per signal kind.
 * @returns the matched signal and text, or undefined when nothing matches.
 */
export function classify(text: unknown, compiled: CompiledPatterns): { signal: string; matched: string } | undefined {
  if (typeof text !== 'string' || text.trim().length === 0) return undefined;
  for (const signal of ['correction', 'capability'] as const) {
    for (const pattern of compiled[signal] ?? []) {
      pattern.lastIndex = 0;
      const match = pattern.exec(text);
      if (match !== null) return { signal, matched: (match[0] as string).slice(0, 80) };
    }
  }
  return undefined;
}

/**
 * Plain text of a `user/message` payload.
 *
 * The event data is the message itself: `{role, content: [{type: 'text', text}]}`.
 * Images and attachments are ignored.
 *
 * @param data - the event payload.
 * @returns the concatenated text parts.
 */
export function userText(data: unknown): string {
  const content = asRecord(data).content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return textParts(content).join('\n');
}

/**
 * Whether a `tool/result` payload is a failure.
 *
 * @param data - the event payload.
 * @returns true when the payload carries an error or an error message.
 */
export function isFailure(data: unknown): boolean {
  if (data === null || typeof data !== 'object') return false;
  const record = data as Record<string, unknown>;
  if (record.error !== undefined && record.error !== null) return true;
  const message = asRecord(record.message);
  return message.isError === true;
}

/**
 * Short text of a tool result, for the error entry draft.
 *
 * @param data - the event payload.
 * @param limit - maximum characters kept.
 * @returns the failure text, trimmed and capped.
 */
export function failureText(data: unknown, limit = 600): string {
  const record = asRecord(data);
  const message = asRecord(record.message);
  const content = message.content;
  const parts: string[] = [];
  if (Array.isArray(content)) {
    parts.push(...textParts(content));
  } else if (typeof content === 'string') {
    parts.push(content);
  }
  const error = record.error;
  if (error !== undefined && error !== null) {
    const fields = asRecord(error);
    parts.push(
      [fields.name, fields.code, fields.message]
        .filter((part): part is string => typeof part === 'string' && part.length > 0)
        .join(' '),
    );
  }
  return parts.join('\n').trim().slice(0, limit);
}

/**
 * The message the agent sees when a signal went unlogged.
 *
 * Kept short on purpose: it lands as a steering message inside a live turn, and
 * a paragraph of policy there costs attention the actual task needs.
 *
 * @param signal - the detected signal kind.
 * @param matched - the matched text or failure signature.
 * @returns the nudge text.
 */
export function nudgeText(signal: string, matched: string): string {
  const reason =
    signal === 'correction'
      ? `the user corrected you ("${matched}")`
      : signal === 'capability'
        ? `the user asked for a capability that does not exist ("${matched}")`
        : signal === 'repeated_tool_error'
          ? `the same failure repeated: ${matched}`
          : 'a tool call failed';
  return `Learning signal: ${reason}. Call learning_log now with one entry (what was wrong, the pattern, the rule that prevents it), or say in one line why this is not worth keeping. Do not skip silently.`;
}

/**
 * Build one message the plugin can hand to `agent.steer`.
 *
 * `agent.steer` takes a message, not text: it writes the value straight into the
 * durable inbox log, and the log reader refuses anything in `inserted` that is
 * not a message object. A bare string is not a cosmetic mistake, it makes the
 * whole session unreadable on its next load, so every steer goes through here.
 *
 * @param text - the message body.
 * @param summary - one-line summary recorded in the message source.
 * @returns the steer message object.
 */
export function noticeMessage(text: string, summary: string): SteerMessage {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: 'self-improvement', form: 'notice', summary },
  };
}

/**
 * The steering message the agent sees when a signal went unlogged.
 *
 * @param signal - the detected signal kind.
 * @param matched - the matched text or failure signature.
 * @returns the steer message object.
 */
export function nudgeMessage(signal: string, matched: string): SteerMessage {
  return noticeMessage(nudgeText(signal, matched), 'a lesson went unlogged, so the plugin asked the agent for one');
}

/**
 * Whether this session's agent preset is on the list that must stay quiet.
 *
 * A chat channel is the case this exists for: the preset is durable on the
 * session header, so a resumed session keeps answering the same way.
 *
 * @param list - configured preset ids.
 * @param preset - the session's agent preset, as read from the header.
 * @returns true when the preset is listed.
 */
export function presetSkipped(list: readonly string[] | undefined, preset: unknown): boolean {
  if (!Array.isArray(list) || list.length === 0) return false;
  return typeof preset === 'string' && list.includes(preset);
}
