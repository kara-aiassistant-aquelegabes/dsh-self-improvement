/**
 * The shape of a rule that goes into an `AGENTS.md` file.
 *
 * Automatic application writes without a person reading the line first, so the
 * quality bar has to live in code: a rule that is a paragraph, hedges, or carries
 * more than two lines is refused rather than applied. The same helpers serve the
 * manual path (`promote.js`) so a drafted rule and an applied rule cannot drift.
 *
 * @module dsh-self-improvement/rules
 */

/** A rule longer than this is a paragraph, and paragraphs do not get followed. */
export const RULE_MAX_CHARS = 320;

/** Prefixes that make a rule a suggestion instead of an instruction. */
const HEDGES = /^(maybe|consider|perhaps|try to|you might|it would be)\b/i;

/**
 * Why a rule cannot be applied, or `undefined` when it is fine.
 *
 * @param {string} rule
 * @returns {string|undefined}
 */
export function ruleProblem(rule) {
  const text = String(rule ?? '').trim();
  if (text.length === 0) return 'the rule is empty';
  if (text.length > RULE_MAX_CHARS) return `the rule is ${text.length} characters, above ${RULE_MAX_CHARS}`;
  const lines = text.split('\n').filter((line) => line.trim().length > 0);
  if (lines.length > 2) return 'the rule has more than two lines';
  if (HEDGES.test(text.replace(/^[-*]\s*/, ''))) return 'the rule hedges: start it with the action, not with "consider" or "try to"';
  return undefined;
}

/**
 * Normalize a rule into the one line the file holds.
 *
 * A line break inside a rule that passed the two-line check would split it into
 * two bullets, so it becomes a semicolon. Long dashes become commas because the
 * author of this repository writes without them and a rule should read like the
 * rest of the file.
 *
 * @param {string} rule
 * @returns {string}
 */
export function ruleLine(rule) {
  return String(rule ?? '')
    .replace(/[\u2014\u2013]/g, ',')
    .split('\n')
    .map((line) => line.trim().replace(/^[-*]\s*/, ''))
    .filter((line) => line.length > 0)
    .join('; ')
    .replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ')
    .replace(/^,+\s*|,+\s*$/g, '')
    .trim();
}

/**
 * The bullet that goes into an `AGENTS.md` file.
 *
 * The provenance trail (`id`, `seen Nx since DATE`) is what makes the rule
 * reviewable later: it says which entry it came from and how much evidence
 * stood behind it at the moment it was written.
 *
 * @param {object} entry - the source store entry.
 * @param {string} rule - an already normalized rule line.
 * @returns {string}
 */
export function agentsSnippet(entry, rule) {
  const count = entry.fields?.count ?? entry.count ?? '1';
  const first = String(entry.fields?.first ?? entry.first ?? '');
  const id = entry.id ?? entry.fields?.id ?? '';
  const seen = first.length > 0 ? `seen ${count}x since ${first}` : `seen ${count}x`;
  const trail = [id, seen].filter((part) => String(part).length > 0).join(', ');
  return `- ${String(rule).trim()}${trail.length > 0 ? ` (${trail})` : ''}`;
}

/**
 * Whether a normalized rule already appears in a file's text.
 *
 * Comparison ignores the provenance suffix and case, so a second sweep does not
 * write the same instruction twice under a different id.
 *
 * @param {string} fileText
 * @param {string} rule
 * @returns {boolean}
 */
export function rulePresent(fileText, rule) {
  const wanted = normalizeForCompare(rule);
  if (wanted.length === 0) return false;
  for (const line of String(fileText ?? '').split('\n')) {
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    if (bullet === null) continue;
    const body = bullet[1].replace(/\s*\([^()]*\)\s*$/, '');
    if (normalizeForCompare(body) === wanted) return true;
  }
  return false;
}

/** @param {string} text @returns {string} */
function normalizeForCompare(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[\u2014\u2013]/g, ',')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
