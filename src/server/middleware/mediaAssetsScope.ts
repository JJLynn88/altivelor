import type { IncomingMessage, ServerResponse } from 'node:http';

type Handler = (req: IncomingMessage, res: ServerResponse, next: (err?: Error) => void) => void;

/**
 * The only /airo-assets paths the built site requests: generated cabin illustrations under uploads
 * and the brand logo slot. The shared media middleware also resolves every slot in airo-media.json,
 * including hundreds of third-party redirect targets the pages never use, so production stays narrow.
 */
const SERVED_PREFIXES = ['/airo-assets/uploads/', '/airo-assets/images/logo/'] as const;

/** True when a request path is one the production server should resolve through the media middleware. */
export function isServedMediaPath(pathname: string): boolean {
  if (pathname.includes('..')) return false;
  return SERVED_PREFIXES.some((prefix) => pathname.startsWith(prefix) && pathname.length > prefix.length);
}

/** Wraps the shared media middleware so it only sees the paths in SERVED_PREFIXES. */
export function scopeMediaAssets(inner: Handler): Handler {
  return function scopedMediaAssets(req, res, next) {
    const pathname = (req.url ?? '').split('?')[0] ?? '';
    if (isServedMediaPath(pathname)) {
      inner(req, res, next);
      return;
    }
    next();
  };
}
