import { describe, expect, it, vi } from 'vitest';
import { isChunkLoadError } from '../lazy-with-retry';

describe('isChunkLoadError', () => {
  it('recognises stale chunk and dynamic import failures', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: http://x/seller.tsx'))).toBe(true);
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
  });
  it('does not mask genuine application errors', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
  });
});

describe('lazyWithRetry', () => {
  it('rethrows non-chunk errors without reloading', async () => {
    const { lazyWithRetry } = await import('../lazy-with-retry');
    const reload = vi.fn();
    const store = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() };
    const Lazy = lazyWithRetry(() => Promise.reject(new Error('boom')), store, reload) as unknown as { _init: (p: unknown) => unknown; _payload: unknown };
    expect(() => Lazy._init(Lazy._payload)).toThrow();
    await Promise.resolve();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('pending lazy load tracking', () => {
  it('reports a route chunk as pending until it settles, so the server can render again', async () => {
    const { lazyWithRetry, hasPendingLazyLoads, settleLazyLoads } = await import('../lazy-with-retry');
    let release: (mod: { default: () => null }) => void = () => {};
    const factory = () => new Promise<{ default: () => null }>((resolve) => { release = resolve; });
    const Lazy = lazyWithRetry(factory, undefined, vi.fn()) as unknown as { _init: (p: unknown) => unknown; _payload: unknown };

    expect(hasPendingLazyLoads()).toBe(false);
    expect(() => Lazy._init(Lazy._payload)).toThrow(); // React suspends by throwing the pending promise
    expect(hasPendingLazyLoads()).toBe(true);

    release({ default: () => null });
    await settleLazyLoads();
    expect(hasPendingLazyLoads()).toBe(false);
    expect(Lazy._init(Lazy._payload)).toBeTypeOf('function'); // the resolved module is now readable synchronously
  });

  it('stops tracking a chunk that failed to load instead of waiting forever', async () => {
    const { lazyWithRetry, hasPendingLazyLoads, settleLazyLoads } = await import('../lazy-with-retry');
    const Lazy = lazyWithRetry(() => Promise.reject(new Error('boom')), undefined, vi.fn()) as unknown as { _init: (p: unknown) => unknown; _payload: unknown };
    expect(() => Lazy._init(Lazy._payload)).toThrow();
    await settleLazyLoads();
    expect(hasPendingLazyLoads()).toBe(false);
  });
});
