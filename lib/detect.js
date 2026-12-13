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

/**
 * Compile the configured regular expressions once per mount.
 *
 * @param {object} patterns - `{correction: string[], capability: string[]}`.
 * @returns {{correction: RegExp[], capability: RegExp[]}}
 */
export function compilePatterns(patterns) {
  const out = { correction: [], capability: [] };
  for (const key of ['correction', 'capability']) {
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
 * @param {string} text
 * @param {{correction: RegExp[], capability: RegExp[]}} compiled
 * @returns {{signal: string, matched: string}|undefined}
 */
export function classify(text, compiled) {
  if (typeof text !== 'string' || text.trim().length === 0) return undefined;
  for (const signal of ['correction', 'capability']) {
    for (const pattern of compiled[signal] ?? []) {
      pattern.lastIndex = 0;
      const match = pattern.exec(text);
      if (match !== null) return { signal, matched: match[0].slice(0, 80) };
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
 * @param {unknown} data
 * @returns {string}
 */
export function userText(data) {
  const content = data?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const block of content) {
    if (block?.type === 'text' && typeof block.text === 'string') parts.push(block.text);
  }
  return parts.join('\n');
}

/**
 * Whether a `tool/result` payload is a failure.
 *
 * @param {unknown} data
 * @returns {boolean}
 */
export function isFailure(data) {
  if (data === null || typeof data !== 'object') return false;
  if (data.error !== undefined && data.error !== null) return true;
  return data.message?.isError === true;
}

/**
 * Short text of a tool result, for the error entry draft.
 *
 * @param {unknown} data @param {number} [limit]
 * @returns {string}
 */
export function failureText(data, limit = 600) {
  const content = data?.message?.content;
  const parts = [];
  if (Array.isArray(content)) {
    for (const block of content) {
      if (block?.type === 'text' && typeof block.text === 'string') parts.push(block.text);
    }
  } else if (typeof content === 'string') {
    parts.push(content);
  }
  const error = data?.error;
  if (error !== undefined && error !== null) {
    parts.push([error.name, error.code, error.message].filter((part) => typeof part === 'string' && part.length > 0).join(' '));
  }
  return parts.join('\n').trim().slice(0, limit);
}

/**
 * The message the agent sees when a signal went unlogged.
 *
 * Kept short on purpose: it lands as a steering message inside a live turn, and
 * a paragraph of policy there costs attention the actual task needs.
 *
 * @param {string} signal @param {string} matched
 * @returns {string}
 */
export function nudgeText(signal, matched) {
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
 * @param {string} text @param {string} summary
 * @returns {{id: string, role: 'user', content: {type: 'text', text: string}[], source: {kind: string, form: 'notice', summary: string}}}
 */
export function noticeMessage(text, summary) {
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
 * @param {string} signal @param {string} matched
 * @returns {{id: string, role: 'user', content: {type: 'text', text: string}[], source: {kind: string, form: 'notice', summary: string}}}
 */
export function nudgeMessage(signal, matched) {
  return noticeMessage(nudgeText(signal, matched), 'a lesson went unlogged, so the plugin asked the agent for one');
}

/**
 * Whether this session's agent preset is on the list that must stay quiet.
 *
 * A chat channel is the case this exists for: the preset is durable on the
 * session header, so a resumed session keeps answering the same way.
 *
 * @param {string[]|undefined} list configured preset ids
 * @param {string|undefined} preset the session's agent preset
 * @returns {boolean}
 */
export function presetSkipped(list, preset) {
  if (!Array.isArray(list) || list.length === 0) return false;
  return typeof preset === 'string' && list.includes(preset);
}

