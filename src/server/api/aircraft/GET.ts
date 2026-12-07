import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { aircraft } from '../../db/schema.js';
import { gte, lte, eq, or, sql, asc, desc, inArray, type SQLWrapper } from 'drizzle-orm';
import { publicAircraftFields, publicAircraftWhere } from './public-fields.js';

const contains = (field: SQLWrapper, value: string) =>
  sql`${field} like ${`%${value.replace(/[!%_]/g, '!$&')}%`} escape '!'`;

export default async function handler(req: Request, res: Response) {
  try {
    const q = Object.fromEntries(
      Object.entries(req.query).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    );
    const {
      manufacturer, model, cabin_class,
      min_price, max_price, min_year, max_year,
      min_range, max_range, min_passengers,
      location_region, location_country,
      altivelor_verified, featured, search, sort, ids, min_cabin_height, min_cabin_width,
      page = '1', limit = '20',
    } = q;

    const conditions = [];
    const numeric = [min_price, max_price, min_year, max_year, min_range, max_range,
      min_passengers, min_cabin_height, min_cabin_width];
    if (numeric.some(value => value !== undefined && !/^\d{1,12}(?:\.\d{1,2})?$/.test(value))) {
      res.status(400).json({ error: 'Invalid numeric filter' });
      return;
    }
    if (ids !== undefined) {
      const selected = ids.split(',');
      if (selected.length > 24 || selected.some(id => !/^[1-9]\d{0,9}$/.test(id))) {
        res.status(400).json({ error: 'Invalid aircraft selection' });
        return;
      }
      conditions.push(inArray(aircraft.id, selected.map(Number)));
    }
    if (min_cabin_height) conditions.push(gte(aircraft.cabinHeightIn, min_cabin_height));
    if (min_cabin_width) conditions.push(gte(aircraft.cabinWidthIn, min_cabin_width));
    if (min_price || max_price) conditions.push(eq(aircraft.priceOnRequest, false));

    if (manufacturer) conditions.push(eq(aircraft.manufacturer, manufacturer));
    if (model) conditions.push(contains(aircraft.model, model));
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
          contains(sql`concat_ws(' ', ${aircraft.manufacturer}, ${aircraft.model})`, search),
          contains(aircraft.model, search),
          contains(aircraft.cabinClass, search),
          contains(aircraft.locationCity, search),
          contains(aircraft.locationCountry, search)
        )
      );
    }

    const pageNum = Math.min(9_999_999, Math.max(1, parseInt(page) || 1));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const offset = (pageNum - 1) * limitNum;
    const where = publicAircraftWhere(...conditions);

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(aircraft)
      .where(where);
    const total = Number(countResult[0].count);

    const order = sort === 'price' ? [
      asc(sql`case when ${aircraft.priceOnRequest} or ${aircraft.askingPrice} is null then 1 else 0 end`),
      asc(sql`case when not ${aircraft.priceOnRequest} then ${aircraft.askingPrice} end`),
    ] : sort === 'range' ? [desc(aircraft.maxRangeNm)] :
      sort === 'newest' ? [] : [desc(aircraft.featuredListing)];
    const rows = await db.select(publicAircraftFields).from(aircraft).where(where)
      .orderBy(...order, desc(aircraft.year), asc(aircraft.id)).limit(limitNum).offset(offset);

    const regionRows = q.regions === 'true' ? await db
      .select({ name: aircraft.locationRegion, count: sql<number>`count(*)` })
      .from(aircraft).where(where).groupBy(aircraft.locationRegion) : undefined;

    res.json({
      data: rows,
      regions: regionRows?.map(region => ({ ...region, count: Number(region.count) })),
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    console.error('GET /api/aircraft error:', error);
    res.status(500).json({ error: 'Failed to fetch aircraft' });
  }
}
