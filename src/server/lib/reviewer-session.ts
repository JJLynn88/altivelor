import type { Request } from 'express';
import { getAuth } from '../../lib/auth/auth.js';
import { toWebRequest } from '../../lib/auth/express-adapter.js';

export interface Reviewer {
  id: string;
  email: string;
  roles: string[];
}

/** Reviewers are accountable signed-in users; the server-only isAdmin flag grants the role. */
export async function getAuthenticatedReviewer(req: Request): Promise<Reviewer | null> {
  const session = await getAuth().api.getSession({ headers: toWebRequest(req).headers });
  const user = session?.user;
  if (!user || user.isAdmin !== true) return null;
  return { id: user.id, email: user.email.toLowerCase(), roles: ['verification_reviewer'] };
}
