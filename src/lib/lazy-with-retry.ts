import { lazy, type ComponentType } from 'react';

const RELOAD_KEY = 'altivelor:chunk-reload';

/** Route chunk imports started but not yet settled. The server drains these between render passes. */
const pendingLoads = new Set<Promise<unknown>>();

function track<T>(load: Promise<T>): Promise<T> {
  pendingLoads.add(load);
  const forget = () => { pendingLoads.delete(load); };
  load.then(forget, forget);
  return load;
}

/** True while a lazy route chunk is still loading, so a server render pass emitted a Suspense fallback. */
export function hasPendingLazyLoads(): boolean {
  return pendingLoads.size > 0;
}

/**
 * Resolves once every in-flight lazy import has settled and React has had a turn to record the result.
 * renderToString cannot wait for a suspended lazy component, so the first request for each route after a
 * server start would otherwise ship the spinner and make the client log React error 419.
 */
export async function settleLazyLoads(): Promise<void> {
  while (pendingLoads.size > 0) await Promise.allSettled([...pendingLoads]);
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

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
  return lazy(() => track((async () => {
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
  })()));
}
