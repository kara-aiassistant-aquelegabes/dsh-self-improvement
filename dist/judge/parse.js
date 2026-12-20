/**
 * Reading the judge's answer.
 *
 * Models add code fences, add a sentence of agreement before the object, and
 * sometimes return a verdict outside the list. The parser is strict about the
 * contract and tolerant about the packaging: it finds the object, validates
 * every field, and reports what was wrong instead of guessing.
 *
 * @module dsh-self-improvement/judge/parse
 */
import { INVESTIGATION_VERDICTS, TARGETS, VERDICTS } from './prompt.js';
/** A promoted rule longer than this is a paragraph, and paragraphs get ignored. */
export const RULE_MAX_CHARS = 320;
/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
function errorMessage(error) {
    if (error !== null && typeof error === 'object' && 'message' in error) {
        const message = error.message;
        if (message !== null && message !== undefined)
            return String(message);
    }
    return String(error);
}
/**
 * Narrow a parsed JSON value to a record, or `undefined` when it is not a
 * plain object. This is the one cast at the JSON boundary.
 */
function recordOf(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        return undefined;
    return value;
}
/**
 * Strip a fenced block and take the outermost JSON object.
 */
export function extractJson(text) {
    let value = String(text ?? '').trim();
    const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(value);
    if (fenced !== null)
        value = fenced[1].trim();
    const start = value.indexOf('{');
    const end = value.lastIndexOf('}');
    if (start < 0 || end <= start)
        return '';
    return value.slice(start, end + 1);
}
/**
 * Parse and validate one judge answer.
 */
export function parseVerdict(text, options = {}) {
    const raw = String(text ?? '').trim();
    if (raw.length === 0)
        return { ok: false, problem: 'empty answer', raw };
    const json = extractJson(raw);
    if (json.length === 0)
        return { ok: false, problem: 'no JSON object in the answer', raw };
    let parsed;
    try {
        parsed = JSON.parse(json);
    }
    catch (error) {
        return { ok: false, problem: `answer is not valid JSON: ${errorMessage(error)}`, raw };
    }
    const value = recordOf(parsed);
    if (value === undefined) {
        return { ok: false, problem: 'answer is not a JSON object', raw };
    }
    const verdict = String(value.verdict ?? '').trim().toLowerCase();
    if (!VERDICTS.includes(verdict)) {
        return { ok: false, problem: `verdict must be one of ${VERDICTS.join(', ')}`, raw };
    }
    const confidenceRaw = Number(value.confidence);
    if (!Number.isFinite(confidenceRaw))
        return { ok: false, problem: 'confidence is not a number', raw };
    const confidence = Math.min(1, Math.max(0, confidenceRaw));
    const reason = String(value.reason ?? '').trim().slice(0, 800);
    if (reason.length === 0)
        return { ok: false, problem: 'reason is required', raw };
    const result = { ok: true, verdict, confidence, reason };
    if (verdict === 'promote') {
        const rule = String(value.rule ?? '')
            .replace(/\s*\n\s*/g, ' ')
            .trim();
        const maxRule = Number(options.maxRuleChars) > 0 ? Number(options.maxRuleChars) : RULE_MAX_CHARS;
        if (rule.length === 0)
            return { ok: false, problem: 'promote needs a rule', raw };
        if (rule.length > maxRule)
            return { ok: false, problem: `rule is ${rule.length} characters, above ${maxRule}`, raw };
        const target = String(value.target ?? '').trim().toLowerCase();
        if (!TARGETS.includes(target)) {
            return { ok: false, problem: `target must be one of ${TARGETS.join(', ')} for a promoted rule`, raw };
        }
        result.rule = rule;
        result.target = target;
    }
    return result;
}
/**
 * Parse one rule-review answer.
 */
export function parseRuleReview(text, options = {}) {
    const raw = String(text ?? '').trim();
    if (raw.length === 0)
        return { ok: false, problem: 'empty answer', raw };
    const json = extractJson(raw);
    if (json.length === 0)
        return { ok: false, problem: 'no JSON object in the answer', raw };
    let parsed;
    try {
        parsed = JSON.parse(json);
    }
    catch (error) {
        return { ok: false, problem: `answer is not valid JSON: ${errorMessage(error)}`, raw };
    }
    const value = recordOf(parsed);
    if (value === undefined) {
        return { ok: false, problem: 'answer is not a JSON object', raw };
    }
    const decision = String(value.decision ?? '').trim().toLowerCase();
    if (!['keep', 'revise', 'retire'].includes(decision)) {
        return { ok: false, problem: 'decision must be keep, revise or retire', raw };
    }
    const confidenceRaw = Number(value.confidence);
    if (!Number.isFinite(confidenceRaw))
        return { ok: false, problem: 'confidence is not a number', raw };
    const confidence = Math.min(1, Math.max(0, confidenceRaw));
    const reason = String(value.reason ?? '').trim().slice(0, 800);
    if (reason.length === 0)
        return { ok: false, problem: 'reason is required', raw };
    const result = {
        ok: true,
        decision: decision,
        confidence,
        reason,
    };
    if (decision === 'revise') {
        const rule = String(value.rule ?? '')
            .replace(/\s*\n\s*/g, ' ')
            .trim();
        const maxRule = Number(options.maxRuleChars) > 0 ? Number(options.maxRuleChars) : RULE_MAX_CHARS;
        if (rule.length === 0)
            return { ok: false, problem: 'revise needs a rule', raw };
        if (rule.length > maxRule)
            return { ok: false, problem: `rule is ${rule.length} characters, above ${maxRule}`, raw };
        result.rule = rule;
    }
    return result;
}
/**
 * Parse one investigation verdict.
 *
 * Same contract as the entry judge: the packaging is tolerated, the fields are
 * not. `question` is required for `needs_user`, because a verdict that asks for
 * a person without saying what to ask them leaves the agent with nothing to do.
 */
export function parseInvestigationVerdict(text) {
    const raw = String(text ?? '').trim();
    if (raw.length === 0)
        return { ok: false, problem: 'empty answer', raw };
    const json = extractJson(raw);
    if (json.length === 0)
        return { ok: false, problem: 'no JSON object in the answer', raw };
    let parsed;
    try {
        parsed = JSON.parse(json);
    }
    catch (error) {
        return { ok: false, problem: `answer is not valid JSON: ${errorMessage(error)}`, raw };
    }
    const value = recordOf(parsed);
    if (value === undefined) {
        return { ok: false, problem: 'answer is not a JSON object', raw };
    }
    const verdict = String(value.verdict ?? '').trim().toLowerCase();
    if (!INVESTIGATION_VERDICTS.includes(verdict)) {
        return { ok: false, problem: `verdict must be one of ${INVESTIGATION_VERDICTS.join(', ')}`, raw };
    }
    const confidenceRaw = Number(value.confidence);
    if (!Number.isFinite(confidenceRaw))
        return { ok: false, problem: 'confidence is not a number', raw };
    const confidence = Math.min(1, Math.max(0, confidenceRaw));
    const reason = String(value.reason ?? '').trim().slice(0, 800);
    if (reason.length === 0)
        return { ok: false, problem: 'reason is required', raw };
    const result = { ok: true, verdict, confidence, reason };
    if (verdict === 'needs_user') {
        const question = String(value.question ?? '').replace(/\s+/g, ' ').trim().slice(0, 600);
        if (question.length === 0)
            return { ok: false, problem: 'needs_user needs the question to put to the user', raw };
        result.question = question;
    }
    return result;
}
