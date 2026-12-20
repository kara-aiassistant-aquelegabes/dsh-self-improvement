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
/** A promoted rule longer than this is a paragraph, and paragraphs get ignored. */
export declare const RULE_MAX_CHARS = 320;
/** Options accepted by the verdict parsers. */
export interface ParseOptions {
    maxRuleChars?: number;
}
/** Successful `parseVerdict` result. */
export interface VerdictParseOk {
    ok: true;
    verdict: string;
    confidence: number;
    reason: string;
    rule?: string;
    target?: string;
}
/** Failed parse result shared by the three parsers. */
export interface ParseFailure {
    ok: false;
    problem: string;
    raw?: string;
}
/** Result of `parseVerdict`. */
export type VerdictParseResult = VerdictParseOk | ParseFailure;
/** Successful `parseRuleReview` result. */
export interface RuleReviewParseOk {
    ok: true;
    decision: 'keep' | 'revise' | 'retire';
    confidence: number;
    reason: string;
    rule?: string;
}
/** Result of `parseRuleReview`. */
export type RuleReviewParseResult = RuleReviewParseOk | ParseFailure;
/** Successful `parseInvestigationVerdict` result. */
export interface InvestigationVerdictParseOk {
    ok: true;
    verdict: string;
    confidence: number;
    reason: string;
    question?: string;
}
/** Result of `parseInvestigationVerdict`. */
export type InvestigationVerdictParseResult = InvestigationVerdictParseOk | ParseFailure;
/**
 * Strip a fenced block and take the outermost JSON object.
 */
export declare function extractJson(text: unknown): string;
/**
 * Parse and validate one judge answer.
 */
export declare function parseVerdict(text: unknown, options?: ParseOptions): VerdictParseResult;
/**
 * Parse one rule-review answer.
 */
export declare function parseRuleReview(text: unknown, options?: ParseOptions): RuleReviewParseResult;
/**
 * Parse one investigation verdict.
 *
 * Same contract as the entry judge: the packaging is tolerated, the fields are
 * not. `question` is required for `needs_user`, because a verdict that asks for
 * a person without saying what to ask them leaves the agent with nothing to do.
 */
export declare function parseInvestigationVerdict(text: unknown): InvestigationVerdictParseResult;
