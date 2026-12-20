/**
 * The learning store: Markdown files plus an in-memory index.
 *
 * Three files share one block grammar (see `parse.js`): LEARNINGS.md for
 * lessons, ERRORS.md for tool and command failures, PROMOTIONS.md for the
 * ledger of rules that were taken out of the store and into the agent's
 * behaviour. The index is rebuilt from the files on every load and after every
 * external change, so `index.json` is a cache and never a source of truth.
 *
 * Recurrence is the point of the format. An entry carries a `Pattern` slug and
 * three counters; logging the same pattern again updates that entry instead of
 * appending a near duplicate, which is what makes a rule promotable after the
 * third sighting rather than after the third paragraph.
 *
 * @module dsh-self-improvement/store
 */
import { StoreError } from './store-constants.js';
import type { OpenStoreOptions, StoreLike } from './types.js';
export { StoreError };
export { KINDS, MEMORY_ROLES, PRIORITIES, PROMOTION_STATES, STATUSES, TYPES, slug } from './store-constants.js';
export type { StoreKind } from './store-constants.js';
/**
 * Open the store.
 *
 * `options.dir` is the absolute store directory; `options.redact` is the
 * scrubber applied to every field.
 */
export declare function openStore(options: OpenStoreOptions): StoreLike;
