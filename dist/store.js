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
import path from 'node:path';
import { removeBlock } from './parse.js';
import { dateStamp } from './ids.js';
import { KINDS, StoreError, int, kindOf } from './store-constants.js';
import { createStoreReader } from './store-read.js';
import { createStoreWriter } from './store-write.js';
export { StoreError };
export { KINDS, MEMORY_ROLES, PRIORITIES, PROMOTION_STATES, STATUSES, TYPES, slug } from './store-constants.js';
/**
 * Open the store.
 *
 * `options.dir` is the absolute store directory; `options.redact` is the
 * scrubber applied to every field.
 */
export function openStore(options) {
    const dir = path.resolve(options.dir);
    const limits = { maxEntryChars: 8000, maxFileBytes: 2_000_000, ...(options.limits ?? {}) };
    const threshold = {
        minCount: 3,
        minTasks: 2,
        windowDays: 30,
        reviewAfterDays: 30,
        ...(options.promotion ?? {}),
    };
    const redact = typeof options.redact === 'function' ? options.redact : (text) => text;
    const logger = options.logger;
    const paths = {
        learning: path.join(dir, KINDS.learning.file),
        error: path.join(dir, KINDS.error.file),
        promotion: path.join(dir, KINDS.promotion.file),
        index: path.join(dir, 'index.json'),
        backups: path.join(dir, 'backups'),
    };
    const storeState = {
        dir,
        limits,
        threshold,
        redact,
        logger,
        /** Per-kind in-memory copy: file text, parsed blocks, mtime and size. */
        state: new Map(),
        /** id -> block */
        byId: new Map(),
        /** `${pattern}\u0000${scope}` -> block */
        byPattern: new Map(),
        paths,
        queue: Promise.resolve(),
        lastWrite: '',
    };
    const reader = createStoreReader(storeState);
    const writer = createStoreWriter(storeState, reader);
    const state = storeState.state;
    const byId = storeState.byId;
    /** Remove one entry (the unlocked body of `remove`). */
    function removeRaw(id) {
        reader.refresh();
        const block = byId.get(id);
        if (block === undefined)
            throw new StoreError('missing', `no entry ${id}`);
        const kind = kindOf(id);
        const cached = state.get(kind);
        if (cached === undefined)
            throw new StoreError('missing', `entry ${id} is no longer in ${KINDS[kind].file}`);
        const text = removeBlock(cached.text, id);
        if (text === null)
            throw new StoreError('missing', `entry ${id} is no longer in ${KINDS[kind].file}`);
        writer.write(kind, text);
        return { id, file: KINDS[kind].file };
    }
    /** Apply several updates under one lock, restoring every block if one fails. */
    function updateManyRaw(patches) {
        reader.refresh();
        const list = Array.isArray(patches) ? patches : [];
        const originals = [];
        try {
            for (const item of list) {
                const block = byId.get(String(item?.id ?? ''));
                if (block === undefined)
                    throw new StoreError('missing', `no entry ${item?.id}`);
                originals.push(block);
                writer.updateRaw(block.id, item.patch ?? {});
            }
            return list.map((item) => {
                const updated = byId.get(String(item.id));
                if (updated === undefined)
                    throw new StoreError('missing', `no entry ${item.id}`);
                return reader.toRow(updated);
                // `StoreLike.updateMany` declares ParsedBlock[], but this method has
                // always returned entry rows; the cast preserves that on-disk/API shape.
            });
        }
        catch (error) {
            for (const block of originals) {
                try {
                    writer.writeBlock(block);
                }
                catch {
                    // The original write is the best recovery available; the caller sees the first error.
                }
            }
            throw error;
        }
    }
    /** Apply several updates under one lock, restoring every block if one fails. */
    function updateMany(patches) {
        return writer.runLocked(() => updateManyRaw(patches));
    }
    /** Remove one entry under the store lock. */
    function remove(id) {
        return writer.runLocked(() => removeRaw(id));
    }
    /** Merge a cluster of entries into a canonical one, under the store lock. */
    function mergeEntriesRaw(canonicalId, ids) {
        reader.refresh();
        const canonical = byId.get(String(canonicalId ?? ''));
        if (canonical === undefined || canonical.type === 'promotion') {
            throw new StoreError('missing', `no entry ${canonicalId}`);
        }
        const others = [];
        const seen = new Set([canonical.id]);
        for (const id of Array.isArray(ids) ? ids : []) {
            const key = String(id ?? '');
            if (key.length === 0 || seen.has(key))
                continue;
            const block = byId.get(key);
            if (block === undefined || block.type === 'promotion')
                throw new StoreError('missing', `no entry ${key}`);
            seen.add(key);
            others.push(block);
        }
        if (others.length === 0)
            throw new StoreError('invalid', 'pass at least one other entry id to merge');
        const all = [canonical, ...others];
        for (const block of all) {
            const status = block.fields.status ?? 'pending';
            if (!['pending', 'approved'].includes(status)) {
                throw new StoreError('invalid', `${block.id} is ${status}; only pending or approved entries can be merged`);
            }
            const live = reader.promotionFor(block.fields.pattern ?? '');
            if (live !== undefined) {
                throw new StoreError('invalid', `${block.id} has a live promotion; review or retire the rule first`);
            }
        }
        let count = 0;
        let tasks = 0;
        let first = '';
        let last = '';
        const tags = new Set();
        const related = new Set();
        const supersedes = new Set();
        let quote = '';
        let session = '';
        for (const block of all) {
            count += int(block.fields.count);
            tasks = Math.max(tasks, int(block.fields.tasks));
            const valueFirst = String(block.fields.first ?? '');
            if (valueFirst.length > 0 && (first.length === 0 || valueFirst < first))
                first = valueFirst;
            const valueLast = String(block.fields.last ?? '');
            if (valueLast.length > 0 && (last.length === 0 || valueLast > last))
                last = valueLast;
            for (const tag of String(block.fields.tags ?? '').split(',')) {
                const clean = tag.trim();
                if (clean.length > 0)
                    tags.add(clean);
            }
            for (const file of String(block.fields.related ?? '').split(',')) {
                const clean = file.trim();
                if (clean.length > 0)
                    related.add(clean);
            }
            for (const id of String(block.fields.supersedes ?? '').split(',')) {
                const clean = id.trim();
                if (clean.length > 0)
                    supersedes.add(clean);
            }
            if (quote.length === 0 && String(block.fields.quote ?? '').length > 0)
                quote = String(block.fields.quote);
            if (session.length === 0 && String(block.fields.session ?? '').length > 0)
                session = String(block.fields.session);
        }
        for (const block of others)
            supersedes.add(block.id);
        const canonicalNext = writer.merge(canonical, {
            fields: {
                count: String(count),
                tasks: String(tasks),
                first,
                last,
                tags: [...tags].join(', '),
                related: [...related].join(', '),
                supersedes: [...supersedes].join(', '),
                quote,
                session,
            },
        });
        writer.assertSize(canonicalNext);
        writer.writeBlock(canonicalNext);
        const stamped = dateStamp();
        for (const block of others) {
            const resolved = writer.merge(block, {
                fields: { status: 'resolved' },
                sections: { resolution: `Merged into ${canonical.id} on ${stamped}.` },
            });
            writer.assertSize(resolved);
            writer.writeBlock(resolved);
        }
        return {
            canonical: canonical.id,
            ids: others.map((block) => block.id),
            count,
            tasks,
            first,
            last,
            tags: [...tags],
            related: [...related],
            supersedes: [...supersedes],
        };
    }
    /** Merge a cluster of entries into a canonical one, under the store lock. */
    function mergeEntries(canonicalId, ids) {
        return writer.runLocked(() => mergeEntriesRaw(canonicalId, ids));
    }
    /**
     * Record a proposal on the promotion that governs this entry.
     *
     * Called when someone asks to promote before the threshold was reached, so the
     * request has a record even without three sightings.
     */
    function proposePromotionRaw(id, proposal) {
        reader.refresh();
        const entry = byId.get(id);
        if (entry === undefined)
            throw new StoreError('missing', `no entry ${id}`);
        let record = reader.promotionFor(entry.fields.pattern ?? '');
        if (record === undefined) {
            record = writer.maybePromote(entry) ?? writer.createPromotionForEntry(entry, `Requested manually for ${id}.`);
        }
        if (record === undefined)
            throw new StoreError('missing', `no promotion can be created for ${id}`);
        const patch = {
            fields: { state: 'proposed', target: proposal.target, paths: String(proposal.paths ?? ''), check: String(proposal.check ?? '') },
            sections: { summary: proposal.rule, action: proposal.snippet },
        };
        if (proposal.details !== undefined)
            patch.sections.details = proposal.details;
        const merged = writer.merge(record, patch);
        writer.assertSize(merged);
        return writer.writeBlock(merged);
    }
    /** Record one manual proposal under the store lock. */
    function proposePromotion(id, proposal) {
        return writer.runLocked(() => proposePromotionRaw(id, proposal));
    }
    const store = {
        dir,
        paths,
        ensure: reader.ensure,
        refresh: reader.refresh,
        log: writer.log,
        update: writer.update,
        updateMany,
        remove,
        get: reader.get,
        search: reader.search,
        stats: reader.stats,
        approved: reader.approved,
        promotionFor: reader.promotionFor,
        proposePromotion,
        mergeEntries,
        createPromotion: writer.createPromotion,
        raw: reader.raw,
    };
    return store;
}
