import type { Request, Response } from 'express';
import type { RowDataPacket } from 'mysql2';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/client.js';
import { SHOWROOM_AIRCRAFT } from '../../../lib/showroom-data.js';

const modelIds = new Set(SHOWROOM_AIRCRAFT.map(a => a.id));
const requestSchema = z.object({
  requestId: z.string().uuid(),
  aircraftId: z.string().refine(id => modelIds.has(id)),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  date: z.union([z.literal(''), z.string().date()]),
}).strict();

function identity(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'private, no-store');
  const actor = req.get('X-Review-Identity');
  if (process.env.PRIVATE_VIEWING_STAGE !== 'enabled' || !actor || actor.length > 128) {
    res.status(403).json({ error: 'Private staging access required.' });
    return null;
  }
  return actor;
}

export async function recordViewing(req: Request, res: Response) {
  const actor = identity(req, res);
  if (!actor) return;
  if (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site') {
    res.status(403).json({error: 'Use the private showroom form.'});
    return;
  }
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Check the aircraft, contact details and preferred date.'});
    return;
  }
  const {requestId, aircraftId, name, email, date} = parsed.data;
  try {
    const matches = await db.transaction(async tx => {
      await tx.execute(sql`INSERT INTO review_viewing_requests
        (actor, request_id, aircraft_id, contact_name, email, preferred_date)
        VALUES (${actor}, ${requestId}, ${aircraftId}, ${name}, ${email}, ${date || null})
        ON DUPLICATE KEY UPDATE request_id = request_id`);
      const [rows] = await tx.execute(sql`SELECT aircraft_id, contact_name, email,
        DATE_FORMAT(preferred_date, '%Y-%m-%d') AS requested_date FROM review_viewing_requests
        WHERE actor = ${actor} AND request_id = ${requestId}`);
      const row = Array.isArray(rows) ? (rows as RowDataPacket[])[0] : undefined;
      return row?.aircraft_id === aircraftId && row.contact_name === name && row.email === email && row.requested_date === (date || null);
    });
    if (!matches) {res.status(409).json({error:'This reference already records a different request.'}); return;}
    res.status(200).json({requestId, status:'received'});
  } catch {
    res.status(503).json({error:'Unable to confirm receipt. Please retry.'});
  }
}

export async function reviewViewings(req: Request, res: Response) {
  if (!authorizedReviewer(req, res)) return;
  try {
    const [rows] = await db.execute(sql`SELECT request_id, aircraft_id, actor AS submitted_by,
      created_at AS received_at, contact_name, email, preferred_date, 'received' AS status
      FROM review_viewing_requests ORDER BY created_at DESC, request_id LIMIT 100`);
    res.json({requests:rows});
  } catch {
    res.status(503).json({error:'Unable to load the review inbox.'});
  }
}

function authorizedReviewer(req: Request, res: Response) {
  const actor = identity(req, res);
  if (!actor) return false;
  if (actor === process.env.PRIVATE_VIEWING_REVIEWER) return true;
  res.status(403).json({error:'Reviewer access required.'});
  return false;
}

export async function reviewListingIntake(req: Request, res: Response) {
  if (!authorizedReviewer(req, res)) return;
  try {
    const [rows] = await db.execute(sql`SELECT l.id, l.manufacturer, l.model, l.status, s.seller_role
      FROM exchange_listings l JOIN exchange_sellers s ON s.id = l.seller_id
      WHERE l.status = 'pending_review' ORDER BY l.id DESC LIMIT 100`);
    res.json({listings:rows});
  } catch {
    res.status(503).json({error:'Unable to load the listing review inbox.'});
  }
}
