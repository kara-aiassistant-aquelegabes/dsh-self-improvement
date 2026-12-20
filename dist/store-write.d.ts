import type { StoreReader, StoreState, StoreWriter } from './store-types.js';
/** Build the write side of the store over the shared state and the reader. */
export declare function createStoreWriter(storeState: StoreState, reader: StoreReader): StoreWriter;
