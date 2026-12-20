/**
 * The fast judge: four questions a classifier can answer, and the rules that
 * turn those answers into a verdict.
 *
 * The point of this stage is to settle the obvious cases without generating a
 * token: noise, duplicates and clean lessons that are not ready for a rule.
 * Promotion is never settled here, because a rule is text and this stage does
 * not write text.
 *
 * @module dsh-self-improvement/judge/questions
 */

import { clip, neutralize } from './prompt.js';
import type { PatternSummary, PromptEntry } from './prompt.js';
import type { EntryRow } from '../types.js';

/** One typed question in the shape the decision endpoint accepts. */
export interface FastQuestionSpec {
  type: string;
  instructions: string;
  criteria: Record<string, string>;
}

/** Context accepted by `buildFastState`. */
export interface FastStateContext {
  agentsExcerpt?: string;
  patterns?: PatternSummary[];
  maxChars?: number;
  maxAgentsChars?: number;
}

/** One normalized choice answer. */
export interface ChoiceAnswer {
  choice: string;
  confidence: number;
}

/** Result of `composeVerdict`. */
export interface ComposedVerdict {
  verdict: string;
  confidence: number;
  decisive: string | undefined;
  missing: string[];
}

/** The four typed questions, in the shape the decision endpoint accepts. */
export const FAST_QUESTIONS: Record<string, FastQuestionSpec> = {
  durabilidade: {
    type: 'choice',
    instructions:
      'The entry describes something the agent learned during real work, or a rule the user asked it to adopt. Does it record a concrete behaviour that cost something, or is it noise?',
    criteria: {
      licao: 'a concrete behaviour is named, and something was lost: time, trust, money, or a wrong answer the user had to correct; a directive the user asked for counts when it names a trigger and an action',
      ruido: 'a mood, a wish, a typo with no lesson, a restatement of documentation, or a one-off incident with no behaviour behind it',
      indefinido: 'the text does not allow deciding between the two',
    },
  },
  duplicata: {
    type: 'choice',
    instructions:
      'Does the AGENTS.md excerpt already state the behaviour this entry asks for, or cover it well enough that a new rule would repeat it?',
    criteria: {
      coberto: 'the excerpt already says this, in the same or stronger words',
      parcial: 'the excerpt touches the subject but does not state this behaviour',
      novo: 'the excerpt does not cover it',
    },
  },
  acionabilidade: {
    type: 'choice',
    instructions:
      'Look at the action field. Could someone check, after the fact, whether the rule was followed?',
    criteria: {
      especifica: 'the action names a trigger and an action, both observable',
      vaga: 'the action is generic, hedged with "consider" or "be careful", or has no trigger',
      indefinida: 'the action is empty or unreadable',
    },
  },
  promocao: {
    type: 'choice',
    instructions:
      'Given the sights and dates shown for this entry, does the evidence carry a permanent rule in the agent instructions now?',
    criteria: {
      agora: 'one expensive failure, or repeated sightings, already justify a rule',
      depois: 'the lesson is real but the evidence is thin; wait for another sighting',
      nunca: 'no amount of repetition would justify a rule, because the lesson does not generalise',
    },
  },
};

/**
 * The state the classifier reads.
 *
 */
export function buildFastState(entry: PromptEntry | EntryRow, context: FastStateContext = {}): string {
  const maxChars = Number(context.maxChars) > 0 ? Number(context.maxChars) : 4000;
  const maxAgents = Number(context.maxAgentsChars) > 0 ? Number(context.maxAgentsChars) : 4000;
  const lines: string[] = [
    `ENTRY ${entry.id}`,
    `type: ${entry.type} | priority: ${entry.priority} | area: ${entry.area} | scope: ${entry.scope}`,
    `memory: ${entry.memory || 'lesson'}`,
    `pattern: ${entry.pattern || '(none)'} | seen: ${entry.count} | days: ${entry.tasks} | first: ${entry.first} | last: ${entry.last}`,
    '',
    'SUMMARY:',
    clip(neutralize(entry.summary), maxChars),
    '',
    'DETAILS:',
    clip(neutralize(entry.details), maxChars),
    '',
    'ACTION:',
    clip(neutralize(entry.action), maxChars),
  ];
  const patterns = Array.isArray(context.patterns) ? context.patterns.slice(0, 40) : [];
  if (patterns.length > 0) {
    lines.push('', 'EXISTING PATTERNS');
    for (const item of patterns) lines.push(`- ${item.pattern} (${item.count})`);
  }
  const agents = String(context.agentsExcerpt ?? '').trim();
  if (agents.length > 0) lines.push('', 'AGENTS.md EXCERPT', clip(neutralize(agents), maxAgents));
  return lines.join('\n');
}

/**
 * Extract a normalized choice and clamped confidence from one answer, falling back to its highest-probability criterion.
 */
function choiceOf(answer: unknown): ChoiceAnswer | undefined {
  if (answer === null || typeof answer !== 'object') return undefined;
  const record = answer as Record<string, unknown>;
  const confidence = Number(record.confidence);
  const normalized = Number.isFinite(confidence) ? Math.min(1, Math.max(0, confidence)) : 0.5;
  if (typeof record.choice === 'string' && record.choice.length > 0) {
    return { choice: record.choice, confidence: normalized };
  }
  const probabilities = record.probabilities;
  if (probabilities === null || typeof probabilities !== 'object') return undefined;
  let best: { choice: string; probability: number } | undefined;
  for (const [choice, value] of Object.entries(probabilities as Record<string, unknown>)) {
    const probability = Number(value);
    if (!Number.isFinite(probability)) continue;
    if (best === undefined || probability > best.probability) best = { choice, probability };
  }
  if (best === undefined) return undefined;
  return { choice: best.choice, confidence: normalized };
}

/**
 * Turn the classifier's answers into a verdict.
 *
 * Rules run in order and the first one that fires wins, so a duplicate is a
 * duplicate even when the entry is otherwise well written.
 *
 */
export function composeVerdict(answers: Record<string, unknown> | undefined | null): ComposedVerdict {
  const read: Record<string, ChoiceAnswer> = {};
  const missing: string[] = [];
  for (const name of Object.keys(FAST_QUESTIONS)) {
    const value = choiceOf(answers?.[name]);
    if (value === undefined) missing.push(name);
    else read[name] = value;
  }
  if (missing.length > 0) {
    return { verdict: 'needs-evidence', confidence: 0, decisive: undefined, missing };
  }

  // The missing check above guarantees every question was read.
  const durability = read.durabilidade as ChoiceAnswer;
  const duplicate = read.duplicata as ChoiceAnswer;
  const actionable = read.acionabilidade as ChoiceAnswer;
  const promotion = read.promocao as ChoiceAnswer;

  if (durability.choice === 'ruido') {
    return { verdict: 'deny', confidence: durability.confidence, decisive: 'durabilidade', missing };
  }
  if (duplicate.choice === 'coberto') {
    return { verdict: 'deny', confidence: duplicate.confidence, decisive: 'duplicata', missing };
  }
  if (durability.choice !== 'licao') {
    return { verdict: 'needs-evidence', confidence: durability.confidence, decisive: 'durabilidade', missing };
  }
  if (actionable.choice === 'vaga' || actionable.choice === 'indefinida') {
    return { verdict: 'needs-evidence', confidence: actionable.confidence, decisive: 'acionabilidade', missing };
  }
  if (promotion.choice === 'agora' && durability.choice === 'licao') {
    return {
      verdict: 'promote',
      confidence: Math.min(durability.confidence, promotion.confidence),
      decisive: 'promocao',
      missing,
    };
  }
  return { verdict: 'keep', confidence: durability.confidence, decisive: 'durabilidade', missing };
}
