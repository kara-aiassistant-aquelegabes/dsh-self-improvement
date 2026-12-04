/**
 * The language entries are written in.
 *
 * The store is a file a person reads months later, next to AGENTS.md and the
 * skills, which are written in English. A session in Portuguese that appends
 * Portuguese entries therefore produces a store nobody can search with one
 * query. The rule is the same one the skills follow: prose in English by
 * default, and the deployment can change it.
 *
 * A configured language is prose the model writes, so the plugin cannot enforce
 * it. What it can do is put the instruction where the model reads it every
 * turn: the tool description, and the skill body on invocation.
 *
 * @module dsh-self-improvement/language
 */

/** Language every entry uses when the configuration says nothing. */
export const DEFAULT_LANGUAGE = 'en';

/**
 * Names for the codes people actually type.
 *
 * The value goes into an English sentence, so it needs a name, not a code. An
 * unknown code is used as written, which is what someone who wants Japanese and
 * types `Japanese` expects.
 */
export const LANGUAGE_NAMES = Object.freeze({
  en: 'English',
  'en-US': 'English',
  'en-GB': 'English',
  pt: 'Portuguese',
  'pt-BR': 'Brazilian Portuguese',
  'pt-PT': 'European Portuguese',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  nl: 'Dutch',
  ja: 'Japanese',
  ko: 'Korean',
  'zh-CN': 'Simplified Chinese',
  'zh-TW': 'Traditional Chinese',
  ru: 'Russian',
});

/**
 * The configured language, normalised.
 *
 * @param {unknown} value
 * @returns {string} a non-empty language code or name.
 */
export function languageOf(value) {
  if (typeof value !== 'string') return DEFAULT_LANGUAGE;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_LANGUAGE;
}

/**
 * The name used in the instruction, for a code that may not be in the map.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function languageName(value) {
  const code = languageOf(value);
  return LANGUAGE_NAMES[code] ?? code;
}

/**
 * The instruction appended to every description that produces prose.
 *
 * Kept to two sentences on purpose: it lands in tool descriptions, which are
 * read on every turn, and a paragraph there costs attention the actual task
 * needs.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function languageDirective(value) {
  const name = languageName(value);
  return `Write the prose of every entry (summary, details, action, resolution) in ${name}. Keep pattern slugs, ids, keys and tags in ASCII English whatever the language.`;
}
