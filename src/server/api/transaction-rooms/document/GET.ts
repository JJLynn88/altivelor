import type { Request, Response } from 'express';
import { downloadDocument, ServiceError } from '../../../lib/transaction-room-service.js';
import { param, principalOf, store } from '../../../lib/room-http.js';
import { CryptoConfigError } from '../../../lib/document-crypto.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const p = await principalOf(req);
    const file = await downloadDocument(store, p, param(req, 'roomId'), param(req, 'docId'));
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.fileName.replace(/[^\w.\- ]/g, '_')}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).end(file.bytes);
  } catch (error) {
    if (error instanceof ServiceError) res.status(error.status).json({ error: error.message });
    else if (error instanceof CryptoConfigError) res.status(503).json({ error: 'Document storage is not configured.' });
    else res.status(500).json({ error: 'Unexpected error.' });
  }
}
