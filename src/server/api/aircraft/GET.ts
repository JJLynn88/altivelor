import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { aircraft } from '../../db/schema.js';
import { gte, lte, eq, like, or, sql } from 'drizzle-orm';
import { publicAircraftFields, publicAircraftWhere } from './public-fields.js';

export default async function handler(req: Request, res: Response) {
  try {
    const q = req.query as Record<string, string>;
    const {
      manufacturer, model, cabin_class,
      min_price, max_price, min_year, max_year,
      min_range, max_range, min_passengers,
      location_region, location_country,
      altivelor_verified, featured, search,
      page = '1', limit = '20',
    } = q;

    const conditions = [];

    if (manufacturer) conditions.push(eq(aircraft.manufacturer, manufacturer));
    if (model) conditions.push(like(aircraft.model, `%${model}%`));
    if (cabin_class) conditions.push(eq(aircraft.cabinClass, cabin_class));
    if (min_price) conditions.push(gte(aircraft.askingPrice, min_price));
    if (max_price) conditions.push(lte(aircraft.askingPrice, max_price));
    if (min_year) conditions.push(gte(aircraft.year, parseInt(min_year)));
    if (max_year) conditions.push(lte(aircraft.year, parseInt(max_year)));
    if (min_range) conditions.push(gte(aircraft.maxRangeNm, parseInt(min_range)));
    if (max_range) conditions.push(lte(aircraft.maxRangeNm, parseInt(max_range)));
    if (min_passengers) conditions.push(gte(aircraft.passengerCapacity, parseInt(min_passengers)));
    if (location_region) conditions.push(eq(aircraft.locationRegion, location_region));
    if (location_country) conditions.push(eq(aircraft.locationCountry, location_country));
    if (altivelor_verified !== undefined) conditions.push(eq(aircraft.altivelorVerified, altivelor_verified === 'true'));
    if (featured !== undefined) conditions.push(eq(aircraft.featuredListing, featured === 'true'));

    if (search) {
      conditions.push(
        or(
          like(aircraft.manufacturer, `%${search}%`),
          like(aircraft.model, `%${search}%`),
          like(aircraft.cabinClass, `%${search}%`),
          like(aircraft.locationCity, `%${search}%`),
          like(aircraft.locationCountry, `%${search}%`)
        )
      );
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (pageNum - 1) * limitNum;
    const where = publicAircraftWhere(...conditions);

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(aircraft)
      .where(where);
    const total = Number(countResult[0].count);

    const rows = await db.select(publicAircraftFields).from(aircraft).where(where).limit(limitNum).offset(offset);

    res.json({
      data: rows,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    console.error('GET /api/aircraft error:', error);
    res.status(500).json({ error: 'Failed to fetch aircraft', message: String(error) });
  }
}
