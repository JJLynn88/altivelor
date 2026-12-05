import type { Request, Response } from 'express';
import { assignParticipant } from '../../../lib/transaction-room-service.js';
import { param, respond, store } from '../../../lib/room-http.js';

export default function handler(req: Request, res: Response) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  return respond(req, res, async (p) => { await assignParticipant(store, p, param(req, 'roomId'), body['email'], body['role']); });
}
