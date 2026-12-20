import type { StoreKind } from './store-constants.js';
import type { EntryPatch, EntryRow, LogInput, LogResult, LoggerLike, ParsedBlock, PromotionThreshold, SearchQuery, StoreEntry, StoreLimits, StoreStats } from './types.js';
/** One cached document: file text, parsed blocks, mtime and size. */
export interface CachedDoc {
    text: string;
    blocks: ParsedBlock[];
    mtimeMs: number;
    sizeBytes: number;
}
/** A patch merged into a block: flat fields and/or prose sections. */
export interface MergePatch {
    fields?: Record<string, unknown>;
    sections?: Record<string, unknown>;
}
/** A block ready to render: `extra`/`raw` default when freshly built. */
export interface RenderableBlock {
    id: string;
    type: string;
    fields: Record<string, string | undefined>;
    sections: Record<string, string>;
    extra?: string[];
    raw?: string;
}
/** The store file paths, keyed by kind plus the index and the backup directory. */
export interface StorePaths {
    learning: string;
    error: string;
    promotion: string;
    index: string;
    backups: string;
}
/** Shared mutable state every store reader and writer closes over. */
export interface StoreState {
    dir: string;
    limits: StoreLimits;
    threshold: PromotionThreshold;
    redact: (text: string) => string;
    logger: LoggerLike | undefined;
    /** Per-kind in-memory copy: file text, parsed blocks, mtime and size. */
    state: Map<StoreKind, CachedDoc>;
    /** id -> block */
    byId: Map<string, ParsedBlock>;
    /** `${pattern}\u0000${scope}` -> block */
    byPattern: Map<string, ParsedBlock>;
    paths: StorePaths;
    queue: Promise<unknown>;
    lastWrite: string;
}
/** Read side of the store: disk sync, index maps and queries. */
export interface StoreReader {
    ensure(): StorePaths;
    refresh(): void;
    read(kind: StoreKind): string;
    reindex(): void;
    search(query?: SearchQuery): {
        total: number;
        entries: EntryRow[];
    };
    matches(block: ParsedBlock, needle: string): boolean;
    toRow(block: ParsedBlock): EntryRow;
    get(id: string): StoreEntry | undefined;
    stats(): StoreStats;
    approved(): EntryRow[];
    promotionFor(pattern: string): ParsedBlock | undefined;
    livePromotion(key: string): ParsedBlock | undefined;
    raw(kind: string): string;
}
/** Write side of the store: locked mutations plus the helpers the facade composes. */
export interface StoreWriter {
    log(input: LogInput): LogResult;
    update(id: string, patch: EntryPatch): ParsedBlock;
    createPromotion(id: string): ParsedBlock | undefined;
    runLocked<T>(fn: () => T): T;
    merge<T extends {
        fields: Record<string, string>;
        sections: Record<string, string>;
    }>(block: T, patch: MergePatch): T;
    assertSize(entry: {
        fields?: Record<string, string>;
        sections?: Record<string, string>;
    }): void;
    write(kind: StoreKind, text: string): void;
    writeBlock(block: ParsedBlock): ParsedBlock;
    maybePromote(entry: ParsedBlock): ParsedBlock | undefined;
    createPromotionForEntry(entry: ParsedBlock, reason: string): ParsedBlock | undefined;
    updateRaw(id: string, patch: EntryPatch): ParsedBlock;
}
