import type { Request, Response } from 'express';
import { deleteOwnerRoom } from '../../../lib/transaction-room-service.js';
import { param, respond, store } from '../../../lib/room-http.js';

export default function handler(req: Request, res: Response) {
  return respond(req, res, async (p) => { await deleteOwnerRoom(store, p, param(req, 'roomId')); });
}
