import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { exchangeListings, exchangeSellers } from '../../../db/schema.js';
import { and, eq, ne } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const required = ['sellerId', 'manufacturer', 'model', 'year', 'serialNumber'];
    for (const f of required) {
      if (!body[f]) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }

    const sellerId = Number(body.sellerId);
    const sessionToken = typeof body.sessionToken === 'string' ? body.sessionToken : '';
    if (!Number.isSafeInteger(sellerId) || sellerId <= 0 || !sessionToken) {
      res.status(403).json({ error: 'Invalid seller credentials' });
      return;
    }

    const sellers = await db.select({ id: exchangeSellers.id })
      .from(exchangeSellers)
      .where(and(eq(exchangeSellers.id, sellerId), eq(exchangeSellers.sessionToken, sessionToken)))
      .limit(1);
    if (sellers.length === 0) {
      res.status(403).json({ error: 'Invalid seller credentials' });
      return;
    }

    // Deduplicate by MSN
    const msn = String(body.serialNumber).trim().toUpperCase();
    const existing = await db.select({ id: exchangeListings.id })
      .from(exchangeListings)
      .where(and(eq(exchangeListings.serialNumber, msn), ne(exchangeListings.status, 'withdrawn')))
      .limit(1);
    if (existing.length > 0) {
      res.status(409).json({
        error: 'Duplicate listing',
        message: 'A listing may already exist for this aircraft. Contact Altivelor for review.',
      });
      return;
    }

    const [result] = await db.insert(exchangeListings).values({
      sellerId,
      manufacturer: String(body.manufacturer),
      model: String(body.model),
      year: Number(body.year),
      serialNumber: msn,
      registrationNumber: body.registrationNumber ? String(body.registrationNumber) : undefined,
      registrationCountry: body.registrationCountry ? String(body.registrationCountry) : undefined,
      askingPrice: body.askingPrice ? String(body.askingPrice) : undefined,
      priceOnRequest: Boolean(body.priceOnRequest),
      currency: body.currency ? String(body.currency) : 'USD',
      totalAirframeHours: body.totalAirframeHours ? String(body.totalAirframeHours) : undefined,
      totalLandings: body.totalLandings ? Number(body.totalLandings) : undefined,
      engineProgram: body.engineProgram ? String(body.engineProgram) : undefined,
      apuProgram: body.apuProgram ? String(body.apuProgram) : undefined,
      locationCity: body.locationCity ? String(body.locationCity) : undefined,
      locationCountry: body.locationCountry ? String(body.locationCountry) : undefined,
      preferredDeliveryLocation: body.preferredDeliveryLocation ? String(body.preferredDeliveryLocation) : undefined,
      damageHistory: Boolean(body.damageHistory),
      damageHistoryNotes: body.damageHistoryNotes ? String(body.damageHistoryNotes) : undefined,
      previousOwners: body.previousOwners ? Number(body.previousOwners) : undefined,
      maintenanceRecordsDescription: body.maintenanceRecordsDescription ? String(body.maintenanceRecordsDescription) : undefined,
      logbooksAvailable: Boolean(body.logbooksAvailable),
      titleClearDescription: body.titleClearDescription ? String(body.titleClearDescription) : undefined,
      sellerNotes: body.sellerNotes ? String(body.sellerNotes) : undefined,
    });

    res.status(201).json({
      ok: true,
      id: result.insertId,
      message: 'Aircraft listing submitted. Altivelor will verify the aircraft information and seller authority before activating the listing.',
    });
  } catch (err) {
    console.error('Exchange listing POST error:', err);
    res.status(500).json({ error: 'Listing submission failed', message: String(err) });
  }
}
