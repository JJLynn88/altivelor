import type { Request, Response } from 'express';
import { listRooms } from '../../lib/transaction-room-service.js';
import { respond, store } from '../../lib/room-http.js';

export default function handler(req: Request, res: Response) {
  return respond(req, res, (p) => listRooms(store, p));
}
