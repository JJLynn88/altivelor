import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { aircraft } from '../../../db/schema.js';
import { and, gte, eq, desc, asc } from 'drizzle-orm';

interface MissionRequest {
  rangeNm: number;
  passengers: number;
  cabinClass?: string;
  requireVerified?: boolean;
}

export default async function handler(req: Request, res: Response) {
  try {
    const { rangeNm, passengers, cabinClass, requireVerified } = req.body as MissionRequest;

    if (!rangeNm || !passengers) {
      res.status(400).json({ error: 'rangeNm and passengers are required.' });
      return;
    }

    const conditions = [
      eq(aircraft.status, 'active'),
      gte(aircraft.maxRangeNm, rangeNm),
      gte(aircraft.passengerCapacity, passengers),
    ];

    if (cabinClass) conditions.push(eq(aircraft.cabinClass, cabinClass));
    if (requireVerified) conditions.push(eq(aircraft.altivelorVerified, true));

    const rows = await db
      .select({
        id: aircraft.id,
        manufacturer: aircraft.manufacturer,
        model: aircraft.model,
        year: aircraft.year,
        cabinClass: aircraft.cabinClass,
        maxRangeNm: aircraft.maxRangeNm,
        maxCruiseSpeedKtas: aircraft.maxCruiseSpeedKtas,
        passengerCapacity: aircraft.passengerCapacity,
        askingPrice: aircraft.askingPrice,
        altivelorVerified: aircraft.altivelorVerified,
        locationCity: aircraft.locationCity,
        locationCountry: aircraft.locationCountry,
        locationRegion: aircraft.locationRegion,
        cabinHeightIn: aircraft.cabinHeightIn,
        cabinWidthIn: aircraft.cabinWidthIn,
        cabinLengthIn: aircraft.cabinLengthIn,
        featuredListing: aircraft.featuredListing,
        estimatedDryHourlyCost: aircraft.estimatedDryHourlyCost,
      })
      .from(aircraft)
      .where(and(...conditions))
      .orderBy(
        desc(aircraft.altivelorVerified),
        asc(aircraft.maxRangeNm),
        asc(aircraft.askingPrice)
      )
      .limit(20);

    const enriched = rows.map(ac => {
      const speed = ac.maxCruiseSpeedKtas ?? 450;
      const flightHours = rangeNm / speed;
      const rangeMarginPct = ac.maxRangeNm
        ? Math.round(((ac.maxRangeNm - rangeNm) / ac.maxRangeNm) * 100)
        : null;
      const matchScore =
        (ac.altivelorVerified ? 30 : 0) +
        (rangeMarginPct !== null ? Math.max(0, 40 - rangeMarginPct * 0.5) : 0) +
        (ac.passengerCapacity === passengers
          ? 20
          : (ac.passengerCapacity ?? 0) <= passengers + 2
          ? 10
          : 0);

      return {
        ...ac,
        flightHoursEstimate: Math.round(flightHours * 10) / 10,
        fuelGallonsEstimate: null as number | null,
        rangeMarginPct,
        matchScore: Math.round(matchScore),
      };
    });

    enriched.sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      matches: enriched,
      missionSummary: {
        rangeNm,
        passengers,
        cabinClass: cabinClass ?? null,
        totalMatches: enriched.length,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Mission match failed', detail: String(err) });
  }
}
