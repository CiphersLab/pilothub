import type { GlobalOpts } from './types.js';
export declare const DEFAULT_SITE = "https://pilothub.ai";
export declare const DEFAULT_REGISTRY = "https://pilothub.ai";
export declare function resolveRegistry(opts: GlobalOpts): Promise<string>;
export declare function getRegistry(opts: GlobalOpts, params?: {
    cache?: boolean;
}): Promise<string>;
