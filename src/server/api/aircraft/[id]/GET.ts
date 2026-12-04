import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { aircraft } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { publicAircraftFields, publicAircraftWhere } from '../public-fields.js';

export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid id' });

    const rows = await db
      .select(publicAircraftFields)
      .from(aircraft)
      .where(publicAircraftWhere(eq(aircraft.id, id)))
      .limit(1);
    if (!rows.length) return res.status(404).json({ error: 'Aircraft not found' });

    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch aircraft', message: String(error) });
  }
}
