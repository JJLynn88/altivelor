import type { Request, Response } from 'express';

export default async function handler(_req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.status(503).json({ error: 'Mandate responses are unavailable until qualified access is enabled.' });
}
