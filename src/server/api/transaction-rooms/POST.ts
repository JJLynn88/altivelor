import type { Request, Response } from 'express';
import { createRoom } from '../../lib/transaction-room-service.js';
import { respond, store } from '../../lib/room-http.js';

export default function handler(req: Request, res: Response) {
  return respond(req, res, (p) => createRoom(store, p, (req.body as Record<string, unknown> | undefined)?.['aircraftLabel']), 201);
}
