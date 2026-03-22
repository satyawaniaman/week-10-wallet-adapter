import { Buffer } from 'buffer';

// @solana/spl-token and related packages expect Buffer to be globally available
// in the browser. This polyfill makes that work.
(window as any).Buffer = Buffer;
