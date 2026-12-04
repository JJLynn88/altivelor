import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { and, eq, sql } from 'drizzle-orm';
import {
  aviationAircraftFamilies,
  aviationAircraftModels,
  aviationAircraftVariants,
  aviationManufacturers,
  aviationRequiredSpecificationFields,
  aviationSpecificationRevisions,
  aviationSpecificationSources,
  aviationSpecificationValues,
} from '../src/server/db/schema.js';
import { closeConnection, db } from '../src/server/db/client.js';
import {
  parseAviationSpecificationBatch,
  verifyAviationSourceDocument,
} from '../src/server/db/aviation-ingestion.js';

const inputPath = process.argv[2];

if (!inputPath) {
  console.error('Usage: npm run db:aviation-import -- <source-verified-batch.json>');
  process.exitCode = 2;
} else {
  try {
    const input = JSON.parse(await readFile(inputPath, 'utf8')) as unknown;
    const batch = parseAviationSpecificationBatch(input);
    await verifyAviationSourceDocument(
      dirname(resolve(inputPath)),
      batch.source.documentFile,
      batch.source.contentSha256,
    );
    const result = await db.transaction(async (tx) => {
      const [existingManufacturer] = await tx.select({ id: aviationManufacturers.id })
        .from(aviationManufacturers)
        .where(eq(aviationManufacturers.name, batch.manufacturer.name))
        .limit(1);
      let manufacturerId = existingManufacturer?.id;
      if (manufacturerId === undefined) {
        await tx.insert(aviationManufacturers).values({ name: batch.manufacturer.name });
        const [created] = await tx.select({ id: aviationManufacturers.id })
          .from(aviationManufacturers)
          .where(eq(aviationManufacturers.name, batch.manufacturer.name))
          .limit(1);
        if (!created) throw new Error('Manufacturer insert could not be verified.');
        manufacturerId = created.id;
      }

      const [existingFamily] = await tx.select({ id: aviationAircraftFamilies.id })
        .from(aviationAircraftFamilies)
        .where(and(
          eq(aviationAircraftFamilies.manufacturerId, manufacturerId),
          eq(aviationAircraftFamilies.name, batch.family.name),
        ))
        .limit(1);
      let familyId = existingFamily?.id;
      if (familyId === undefined) {
        await tx.insert(aviationAircraftFamilies).values({
          manufacturerId,
          name: batch.family.name,
        });
        const [created] = await tx.select({ id: aviationAircraftFamilies.id })
          .from(aviationAircraftFamilies)
          .where(and(
            eq(aviationAircraftFamilies.manufacturerId, manufacturerId),
            eq(aviationAircraftFamilies.name, batch.family.name),
          ))
          .limit(1);
        if (!created) throw new Error('Aircraft family insert could not be verified.');
        familyId = created.id;
      }

      const [existingModel] = await tx.select({
        id: aviationAircraftModels.id,
        modelCode: aviationAircraftModels.modelCode,
      })
        .from(aviationAircraftModels)
        .where(and(
          eq(aviationAircraftModels.familyId, familyId),
          eq(aviationAircraftModels.name, batch.model.name),
        ))
        .limit(1);
      let modelId = existingModel?.id;
      if (existingModel && batch.model.modelCode && existingModel.modelCode && existingModel.modelCode !== batch.model.modelCode) {
        throw new Error('The model code conflicts with the existing catalog record.');
      }
      if (existingModel && batch.model.modelCode && !existingModel.modelCode) {
        await tx.update(aviationAircraftModels)
          .set({ modelCode: batch.model.modelCode })
          .where(eq(aviationAircraftModels.id, existingModel.id));
      }
      if (modelId === undefined) {
        await tx.insert(aviationAircraftModels).values({
          familyId,
          name: batch.model.name,
          modelCode: batch.model.modelCode ?? null,
        });
        const [created] = await tx.select({ id: aviationAircraftModels.id })
          .from(aviationAircraftModels)
          .where(and(
            eq(aviationAircraftModels.familyId, familyId),
            eq(aviationAircraftModels.name, batch.model.name),
          ))
          .limit(1);
        if (!created) throw new Error('Aircraft model insert could not be verified.');
        modelId = created.id;
      }

      const [existingVariant] = await tx.select({
        id: aviationAircraftVariants.id,
        variantCode: aviationAircraftVariants.variantCode,
      })
        .from(aviationAircraftVariants)
        .where(and(
          eq(aviationAircraftVariants.modelId, modelId),
          eq(aviationAircraftVariants.name, batch.variant.name),
        ))
        .limit(1);
      let variantId = existingVariant?.id;
      if (existingVariant && batch.variant.variantCode && existingVariant.variantCode && existingVariant.variantCode !== batch.variant.variantCode) {
        throw new Error('The variant code conflicts with the existing catalog record.');
      }
      if (existingVariant && batch.variant.variantCode && !existingVariant.variantCode) {
        await tx.update(aviationAircraftVariants)
          .set({ variantCode: batch.variant.variantCode })
          .where(eq(aviationAircraftVariants.id, existingVariant.id));
      }
      if (variantId === undefined) {
        await tx.insert(aviationAircraftVariants).values({
          modelId,
          name: batch.variant.name,
          variantCode: batch.variant.variantCode ?? null,
        });
        const [created] = await tx.select({ id: aviationAircraftVariants.id })
          .from(aviationAircraftVariants)
          .where(and(
            eq(aviationAircraftVariants.modelId, modelId),
            eq(aviationAircraftVariants.name, batch.variant.name),
          ))
          .limit(1);
        if (!created) throw new Error('Aircraft variant insert could not be verified.');
        variantId = created.id;
      }

      const [existingSource] = await tx.select({
        id: aviationSpecificationSources.id,
        sourceUrl: aviationSpecificationSources.sourceUrl,
        publisher: aviationSpecificationSources.publisher,
      })
        .from(aviationSpecificationSources)
        .where(and(
          eq(aviationSpecificationSources.name, batch.source.name),
          eq(aviationSpecificationSources.sourceType, batch.source.sourceType),
        ))
        .limit(1);
      let sourceId = existingSource?.id;
      if (
        existingSource &&
        (existingSource.sourceUrl !== batch.source.sourceUrl || existingSource.publisher !== batch.source.publisher)
      ) {
        throw new Error('Source identity conflicts with the existing catalog record.');
      }
      if (sourceId === undefined) {
        await tx.insert(aviationSpecificationSources).values({
          name: batch.source.name,
          sourceType: batch.source.sourceType,
          sourceUrl: batch.source.sourceUrl,
          publisher: batch.source.publisher,
        });
        const [created] = await tx.select({ id: aviationSpecificationSources.id })
          .from(aviationSpecificationSources)
          .where(and(
            eq(aviationSpecificationSources.name, batch.source.name),
            eq(aviationSpecificationSources.sourceType, batch.source.sourceType),
          ))
          .limit(1);
        if (!created) throw new Error('Source insert could not be verified.');
        sourceId = created.id;
      }

      const [existingRevision] = await tx.select({
        id: aviationSpecificationRevisions.id,
        contentSha256: aviationSpecificationRevisions.contentSha256,
      })
        .from(aviationSpecificationRevisions)
        .where(and(
          eq(aviationSpecificationRevisions.sourceId, sourceId),
          eq(aviationSpecificationRevisions.revisionLabel, batch.source.revisionLabel),
        ))
        .limit(1);
      let sourceRevisionId = existingRevision?.id;
      if (existingRevision && existingRevision.contentSha256 !== batch.source.contentSha256.toLowerCase()) {
        throw new Error('Source revision label conflicts with a different document hash.');
      }
      if (sourceRevisionId === undefined) {
        await tx.insert(aviationSpecificationRevisions).values({
          sourceId,
          revisionLabel: batch.source.revisionLabel,
          publishedAt: batch.source.publishedAt ?? null,
          retrievedAt: new Date(batch.source.retrievedAt),
          contentSha256: batch.source.contentSha256.toLowerCase(),
          notes: batch.source.notes ?? null,
        });
        const [created] = await tx.select({ id: aviationSpecificationRevisions.id })
          .from(aviationSpecificationRevisions)
          .where(and(
            eq(aviationSpecificationRevisions.sourceId, sourceId),
            eq(aviationSpecificationRevisions.revisionLabel, batch.source.revisionLabel),
          ))
          .limit(1);
        if (!created) throw new Error('Source revision insert could not be verified.');
        sourceRevisionId = created.id;
      }

      for (const requiredField of batch.requiredFields) {
        const [existing] = await tx.select({ unit: aviationRequiredSpecificationFields.unit })
          .from(aviationRequiredSpecificationFields)
          .where(and(
            eq(aviationRequiredSpecificationFields.variantId, variantId),
            eq(aviationRequiredSpecificationFields.fieldKey, requiredField.fieldKey),
          ))
          .limit(1);
        if (existing && existing.unit !== (requiredField.unit ?? null)) {
          throw new Error(`Required-field unit conflicts for ${requiredField.fieldKey}.`);
        }
        if (!existing) {
          await tx.insert(aviationRequiredSpecificationFields).values({
            variantId,
            fieldKey: requiredField.fieldKey,
            unit: requiredField.unit ?? null,
          });
        }
      }

      let inserted = 0;
      let unchanged = 0;
      for (const field of batch.specifications) {
        const [existingValue] = await tx.select()
          .from(aviationSpecificationValues)
          .where(and(
            eq(aviationSpecificationValues.variantId, variantId),
            eq(aviationSpecificationValues.fieldKey, field.fieldKey),
            eq(aviationSpecificationValues.sourceRevisionId, sourceRevisionId),
          ))
          .limit(1);

        const verifiedAt = field.verifiedAt ? new Date(field.verifiedAt) : null;
        if (existingValue) {
          if (
            existingValue.value !== field.value ||
            existingValue.unit !== (field.unit ?? null) ||
            existingValue.verificationStatus !== field.verificationStatus ||
            existingValue.verifiedBy !== (field.verifiedBy ?? null) ||
            existingValue.verifiedAt?.getTime() !== verifiedAt?.getTime()
          ) {
            throw new Error(`Imported value conflicts with an existing source revision for ${field.fieldKey}.`);
          }
          unchanged += 1;
          continue;
        }

        const [revisionResult] = await tx.select({
          maxRevision: sql<number>`COALESCE(MAX(${aviationSpecificationValues.revision}), 0)`,
        })
          .from(aviationSpecificationValues)
          .where(and(
            eq(aviationSpecificationValues.variantId, variantId),
            eq(aviationSpecificationValues.fieldKey, field.fieldKey),
          ));
        const revision = Number(revisionResult?.maxRevision ?? 0) + 1;

        await tx.update(aviationSpecificationValues)
          .set({ isCurrent: false })
          .where(and(
            eq(aviationSpecificationValues.variantId, variantId),
            eq(aviationSpecificationValues.fieldKey, field.fieldKey),
            eq(aviationSpecificationValues.isCurrent, true),
          ));
        await tx.insert(aviationSpecificationValues).values({
          variantId,
          fieldKey: field.fieldKey,
          value: field.value,
          unit: field.unit ?? null,
          sourceRevisionId,
          revision,
          verificationStatus: field.verificationStatus,
          verifiedBy: field.verifiedBy ?? null,
          verifiedAt,
          isCurrent: true,
        });
        inserted += 1;
      }

      return { variantId, inserted, unchanged };
    });

    console.log(JSON.stringify({
      result: 'ok',
      variantId: result.variantId,
      insertedValues: result.inserted,
      unchangedValues: result.unchanged,
    }));
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Aviation import failed.');
    process.exitCode = 1;
  } finally {
    await closeConnection();
  }
}
