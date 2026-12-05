import type { Request, Response } from 'express';
export default async function handler(_req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ mandates: [], availability: 'unavailable' });
}
