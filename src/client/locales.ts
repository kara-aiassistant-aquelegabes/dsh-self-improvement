/**
 * Locale dictionaries of the self-improvement panel and settings page.
 *
 * One file per locale so each dictionary stays under the file-size
 * ceiling; this barrel keeps the historical import surface.
 */

import { en } from './locales-en.js';
import { pt } from './locales-pt.js';
import { es } from './locales-es.js';
import { zh } from './locales-zh.js';
import type { LocaleDictionaries } from './types.js';

export { en, pt, es, zh };

/** All four locale dictionaries registered under the plugin namespace. */
export const dictionaries: LocaleDictionaries = { en, pt, es, zh };
