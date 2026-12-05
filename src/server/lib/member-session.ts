import type { Request } from 'express';
import { getAuth } from '../../lib/auth/auth.js';
import { toWebRequest } from '../../lib/auth/express-adapter.js';

export async function getAuthenticatedMemberId(req: Request): Promise<string | null> {
  const authRequest = toWebRequest(req);
  const session = await getAuth().api.getSession({ headers: authRequest.headers });
  return session?.user?.id ?? null;
}
