import { and, eq, sql, type SQL } from 'drizzle-orm';
import { aircraft } from '../../db/schema.js';

export const publicAircraftFields = {
  id: aircraft.id,
  manufacturer: aircraft.manufacturer,
  model: aircraft.model,
  year: aircraft.year,
  askingPrice: sql<string | null>`case when ${aircraft.priceOnRequest} then null else ${aircraft.askingPrice} end`,
  priceOnRequest: aircraft.priceOnRequest,
  estimatedAnnualFixedCost: aircraft.estimatedAnnualFixedCost,
  estimatedDryHourlyCost: aircraft.estimatedDryHourlyCost,
  estimatedWetHourlyCost: aircraft.estimatedWetHourlyCost,
  estimatedAnnualCharterRevenue: aircraft.estimatedAnnualCharterRevenue,
  estimatedNetAnnualCost: aircraft.estimatedNetAnnualCost,
  engineMake: aircraft.engineMake,
  engineModel: aircraft.engineModel,
  apuMake: aircraft.apuMake,
  apuModel: aircraft.apuModel,
  passengerCapacity: aircraft.passengerCapacity,
  sleepingCapacity: aircraft.sleepingCapacity,
  cabinHeightIn: aircraft.cabinHeightIn,
  cabinWidthIn: aircraft.cabinWidthIn,
  cabinLengthIn: aircraft.cabinLengthIn,
  cabinClass: aircraft.cabinClass,
  maxRangeNm: aircraft.maxRangeNm,
  maxCruiseSpeedKtas: aircraft.maxCruiseSpeedKtas,
  maxAltitudeFt: aircraft.maxAltitudeFt,
  locationCity: aircraft.locationCity,
  locationCountry: aircraft.locationCountry,
  locationRegion: aircraft.locationRegion,
  availabilityStatus: aircraft.availabilityStatus,
  availableFrom: aircraft.availableFrom,
  altivelorVerified: aircraft.altivelorVerified,
  listingType: aircraft.listingType,
  featuredListing: aircraft.featuredListing,
};

export function publicAircraftWhere(...additionalConditions: (SQL | undefined)[]) {
  return and(
    eq(aircraft.status, 'active'),
    eq(aircraft.offMarket, false),
    ...additionalConditions,
  );
}
