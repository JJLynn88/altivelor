import type { Request, Response } from 'express';
import { uploadDocument, ServiceError } from '../../../lib/transaction-room-service.js';
import { param, respond, store } from '../../../lib/room-http.js';

/** Body is the raw file (Content-Type application/pdf, image/png or image/jpeg); the name travels in X-File-Name. */
export default function handler(req: Request, res: Response) {
  return respond(req, res, (p) => {
    if (!Buffer.isBuffer(req.body)) throw new ServiceError(400, 'Send the file as a raw PDF, PNG or JPEG body.');
    let name = 'document';
    try { name = decodeURIComponent(String(req.headers['x-file-name'] ?? 'document')); } catch { /* keep default */ }
    return uploadDocument(store, p, param(req, 'roomId'), param(req, 'docId'), name, req.body);
  });
}
