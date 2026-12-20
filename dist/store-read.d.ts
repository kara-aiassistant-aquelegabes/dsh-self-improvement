import type { StoreReader, StoreState } from './store-types.js';
/** Build the read side of the store over the shared state. */
export declare function createStoreReader(storeState: StoreState): StoreReader;
