import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { aircraft } from '../../../db/schema.js';
import { inArray } from 'drizzle-orm';
import { publicAircraftFields, publicAircraftWhere } from '../public-fields.js';

export default async function handler(req: Request, res: Response) {
  try {
    const { ids } = req.query as { ids?: string };
    if (!ids) return res.status(400).json({ error: 'ids query param required' });

    const idList = ids.split(',').map(Number).filter(n => !isNaN(n)).slice(0, 4);
    if (!idList.length) return res.status(400).json({ error: 'No valid ids provided' });

    const rows = await db
      .select(publicAircraftFields)
      .from(aircraft)
      .where(publicAircraftWhere(inArray(aircraft.id, idList)));
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to compare aircraft', message: String(error) });
  }
}
