import type { Request, Response } from 'express';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import {
  aviationAircraftFamilies,
  aviationAircraftModels,
  aviationAircraftVariants,
  aviationManufacturers,
  aviationRequiredSpecificationFields,
  aviationSpecificationValues,
} from '../../../../db/schema.js';
import { buildCompletenessDashboard, type SpecificationStatus } from './dashboard.js';

export default async function handler(_req: Request, res: Response): Promise<void> {
  try {
    const status = sql<SpecificationStatus>`COALESCE(${aviationSpecificationValues.verificationStatus}, 'missing')`;
    const rows = await db.select({
      manufacturer: aviationManufacturers.name,
      model: aviationAircraftModels.name,
      variant: aviationAircraftVariants.name,
      fieldKey: aviationRequiredSpecificationFields.fieldKey,
      status,
      count: sql<number>`COUNT(*)`,
    })
      .from(aviationRequiredSpecificationFields)
      .leftJoin(aviationSpecificationValues, and(
        eq(aviationSpecificationValues.variantId, aviationRequiredSpecificationFields.variantId),
        eq(aviationSpecificationValues.fieldKey, aviationRequiredSpecificationFields.fieldKey),
        eq(aviationSpecificationValues.isCurrent, true),
      ))
      .innerJoin(
        aviationAircraftVariants,
        eq(aviationAircraftVariants.id, aviationRequiredSpecificationFields.variantId),
      )
      .innerJoin(aviationAircraftModels, eq(aviationAircraftModels.id, aviationAircraftVariants.modelId))
      .innerJoin(aviationAircraftFamilies, eq(aviationAircraftFamilies.id, aviationAircraftModels.familyId))
      .innerJoin(aviationManufacturers, eq(aviationManufacturers.id, aviationAircraftFamilies.manufacturerId))
      .groupBy(
        aviationManufacturers.name,
        aviationAircraftModels.name,
        aviationAircraftVariants.name,
        aviationRequiredSpecificationFields.fieldKey,
        status,
      )
      .orderBy(
        aviationManufacturers.name,
        aviationAircraftModels.name,
        aviationAircraftVariants.name,
        aviationRequiredSpecificationFields.fieldKey,
      );

    res.json({
      ...buildCompletenessDashboard(rows),
      dataClassification: 'Model-level technical specifications only; no aircraft owner, seller, listing, or transaction data.',
    });
  } catch (error) {
    console.error('[aviation completeness GET] failed', error instanceof Error ? error.name : 'unknown error');
    res.status(500).json({ error: 'Failed to build aviation data completeness report.' });
  }
}
