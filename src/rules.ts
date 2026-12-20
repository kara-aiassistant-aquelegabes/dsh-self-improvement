/**
 * The shape of a rule that goes into an `AGENTS.md` file.
 *
 * One module holds the bar. An automatic write happens without a person reading
 * the line first, so the check it uses is the only thing standing between the
 * store and the file, and a rule drafted by hand has to be refused for exactly
 * the reasons a sweep refuses it. Two copies of this vocabulary drift, and the
 * drift is invisible until a bad rule is already in the context of every
 * session.
 *
 * No imports, on purpose: this is the bottom of the dependency graph, so both
 * the store (which applies a rule) and `promote.js` (which proposes one) can
 * depend on it without a cycle.
 *
 * @module dsh-self-improvement/rules
 */

/** A rule longer than this is a paragraph, and paragraphs do not get followed. */
export const RULE_MAX_CHARS = 320;

/** Prefixes that make a rule a suggestion instead of an instruction. */
const HEDGES = /^(maybe|consider|perhaps|try to|you might|it would be)\b/i;

/** The parts of a store entry `agentsSnippet` reads for its provenance trail. */
export interface RuleSourceEntry {
  id?: unknown;
  count?: unknown;
  first?: unknown;
  fields?: { count?: unknown; first?: unknown; id?: unknown };
}

/** A rule bullet found in a file, with the provenance suffix it carried. */
export interface RuleLineMatch {
  index: number;
  prefix: string;
  content: string;
  provenance: string;
}

/**
 * Why a rule cannot be applied, or `undefined` when it is fine.
 */
export function ruleProblem(rule: string): string | undefined {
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
 * two bullets, so it becomes a semicolon. A long dash becomes a comma because
 * the rest of these files is written without them, and the space the dash left
 * behind goes with it: `code — always` becomes `code, always` and never
 * `code , always`, which is what a naive replacement writes.
 *
 *
 */
export function ruleLine(rule: string): string {
  return String(rule ?? '')
    .replace(/\s*[\u2014\u2013]\s*/g, ', ')
    .split('\n')
    .map((line) => line.trim().replace(/^[-*]\s*/, ''))
    .filter((line) => line.length > 0)
    .join('; ')
    .replace(/,\s*,+/g, ',')
    .replace(/\s+/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();
}

/**
 * The bullet that goes into an `AGENTS.md` file.
 *
 * The provenance trail (`id`, `seen Nx since DATE`) is what makes the rule
 * reviewable later: it says which entry it came from and how much evidence
 * stood behind it at the moment it was written.
 *
 * The `rule` is an already normalized rule line.
 */
export function agentsSnippet(entry: RuleSourceEntry | undefined, rule: string): string {
  const count = entry?.fields?.count ?? entry?.count ?? '1';
  const first = String(entry?.fields?.first ?? entry?.first ?? '');
  const id = entry?.id ?? entry?.fields?.id ?? '';
  const seen = first.length > 0 ? `seen ${count}x since ${first}` : `seen ${count}x`;
  const trail = [id, seen].filter((part) => String(part).length > 0).join(', ');
  return `- ${String(rule).trim()}${trail.length > 0 ? ` (${trail})` : ''}`;
}

/**
 * The provenance suffix a generated bullet carries, and nothing else.
 *
 * It has to name an entry id, because a rule is allowed to end in a parenthesis
 * of its own: `(the shipped spec, not the draft)` is part of the instruction,
 * while `(LRN-20260101-001, seen 3x)` is bookkeeping. Stripping every trailing
 * parenthesis would silently treat the first rule as already present and never
 * write it.
 */
const PROVENANCE = /\s*\([A-Z]{3}-\d{8}-\d{3},[^()]*\)\s*$/;

/**
 * Whether a normalized rule already appears in a file's text.
 *
 * Comparison ignores the provenance suffix and case, so a second sweep does not
 * write the same instruction twice under a different id, and a rule a person
 * already added by hand counts as present.
 *
 *
 */
export function rulePresent(fileText: string, rule: string): boolean {
  const wanted = normalizeForCompare(rule);
  if (wanted.length === 0) return false;
  for (const line of String(fileText ?? '').split('\n')) {
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    if (bullet === null) continue;
    if (normalizeForCompare((bullet[1] ?? '').replace(PROVENANCE, '')) === wanted) return true;
  }
  return false;
}

/**
 * Find the bullet that carries a rule, with its provenance.
 *
 *
 */
export function findRuleLine(fileText: string, rule: string): RuleLineMatch | undefined {
  const wanted = normalizeForCompare(rule);
  if (wanted.length === 0) return undefined;
  const lines = String(fileText ?? '').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^(\s*[-*]\s+)(.*)$/.exec(lines[index] ?? '');
    if (match === null) continue;
    const content = match[2] ?? '';
    const provenance = PROVENANCE.exec(content)?.[0] ?? '';
    if (normalizeForCompare(content.replace(PROVENANCE, '')) === wanted) {
      return { index, prefix: match[1] ?? '', content, provenance };
    }
  }
  return undefined;
}

/**
 * How many bullet lines carry a rule, so the review can flag a duplicate.
 *
 *
 */
export function ruleCount(fileText: string, rule: string): number {
  const wanted = normalizeForCompare(rule);
  if (wanted.length === 0) return 0;
  let count = 0;
  for (const line of String(fileText ?? '').split('\n')) {
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    if (bullet === null) continue;
    if (normalizeForCompare((bullet[1] ?? '').replace(PROVENANCE, '')) === wanted) count += 1;
  }
  return count;
}

/** Normalize rule text for a presence comparison: case, dashes and punctuation ignored. */
function normalizeForCompare(text: unknown): string {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[\u2014\u2013]/g, ',')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
