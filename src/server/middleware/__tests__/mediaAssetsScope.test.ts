import { describe, expect, it, vi } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { isServedMediaPath, scopeMediaAssets } from '../mediaAssetsScope';

describe('isServedMediaPath', () => {
  it('allows generated cabin uploads and the logo slot', () => {
    expect(isServedMediaPath('/airo-assets/uploads/cabin.png')).toBe(true);
    expect(isServedMediaPath('/airo-assets/images/logo/horizontal/dark')).toBe(true);
  });

  it('refuses the other manifest slots, which redirect to third-party hosts', () => {
    expect(isServedMediaPath('/airo-assets/images/pages/home/hero')).toBe(false);
    expect(isServedMediaPath('/airo-assets/images/showroom/g700-exterior')).toBe(false);
    expect(isServedMediaPath('/airo-assets/videos/anything')).toBe(false);
  });

  it('refuses bare prefixes and traversal attempts', () => {
    expect(isServedMediaPath('/airo-assets/uploads/')).toBe(false);
    expect(isServedMediaPath('/airo-assets/images/logo/')).toBe(false);
    expect(isServedMediaPath('/airo-assets/uploads/../../package.json')).toBe(false);
  });
});

describe('scopeMediaAssets', () => {
  const run = (url: string) => {
    const inner = vi.fn();
    const next = vi.fn();
    scopeMediaAssets(inner)({ url } as IncomingMessage, {} as ServerResponse, next);
    return { inner, next };
  };

  it('hands in-scope paths to the media middleware', () => {
    const { inner, next } = run('/airo-assets/uploads/cabin.png?v=1');
    expect(inner).toHaveBeenCalledOnce();
    expect(next).not.toHaveBeenCalled();
  });

  it('passes everything else on untouched', () => {
    const { inner, next } = run('/airo-assets/images/pages/home/hero');
    expect(inner).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledOnce();
  });
});
