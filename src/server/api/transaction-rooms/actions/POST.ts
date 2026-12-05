import type { Request, Response } from 'express';
import { applyAction, exportOwnerRoom, parseAction } from '../../../lib/transaction-room-service.js';
import { param, respond, store } from '../../../lib/room-http.js';

export default function handler(req: Request, res: Response) {
  return respond(req, res, async (p) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (body?.['action'] === 'export') return exportOwnerRoom(store, p, param(req, 'roomId'));
    return applyAction(store, p, param(req, 'roomId'), parseAction(body));
  });
}
