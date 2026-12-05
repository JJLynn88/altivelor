import type { Request, Response } from 'express';
import { getAuth } from '../../lib/auth/auth.js';
import { toWebRequest } from '../../lib/auth/express-adapter.js';
import { CryptoConfigError } from './document-crypto.js';
import { mysqlRoomStore } from './transaction-room-store.js';
import { ServiceError, type Principal, type RoomStore } from './transaction-room-service.js';

export const store: RoomStore = mysqlRoomStore;

export async function principalOf(req: Request): Promise<Principal> {
  const session = await getAuth().api.getSession({ headers: toWebRequest(req).headers });
  if (!session?.user?.id) throw new ServiceError(401, 'Authentication required.');
  return { userId: session.user.id, isAdmin: Boolean((session.user as { isAdmin?: boolean }).isAdmin) };
}

/** Run a handler body, mapping service errors to HTTP and never leaking internals. */
export async function respond(req: Request, res: Response, run: (p: Principal) => Promise<unknown>, status = 200): Promise<void> {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const result = await run(await principalOf(req));
    if (result !== undefined) res.status(status).json(result);
    else res.status(204).end();
  } catch (error) {
    if (error instanceof ServiceError) res.status(error.status).json({ error: error.message });
    else if (error instanceof CryptoConfigError) res.status(503).json({ error: 'Document storage is not configured.' });
    else if (error instanceof Error && /BETTER_AUTH_SECRET/.test(error.message)) res.status(503).json({ error: 'Authentication not configured.' });
    else {
      console.error('transaction-room error', error instanceof Error ? error.message : 'unknown');
      res.status(500).json({ error: 'Unexpected error.' });
    }
  }
}

export const param = (req: Request, name: string): string => String(req.params[name] ?? '').slice(0, 64);
