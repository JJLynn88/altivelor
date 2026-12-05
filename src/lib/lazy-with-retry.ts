import { lazy, type ComponentType } from 'react';

const RELOAD_KEY = 'altivelor:chunk-reload';

/** True for the errors browsers raise when a route chunk is stale or unreachable. */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically/i.test(message);
}

/**
 * React.lazy that retries a failed import once, then reloads the page once (guarded per session)
 * so a stale dev server or a redeployed build recovers instead of showing a crash.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined = typeof window !== 'undefined' ? window.sessionStorage : undefined,
  reload: () => void = () => window.location.reload(),
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      storage?.removeItem(RELOAD_KEY);
      return mod;
    } catch (first) {
      if (!isChunkLoadError(first)) throw first;
      try {
        return await factory();
      } catch (second) {
        if (storage && !storage.getItem(RELOAD_KEY)) {
          storage.setItem(RELOAD_KEY, '1');
          reload();
          return new Promise<{ default: T }>(() => {});
        }
        throw second;
      }
    }
  });
}
