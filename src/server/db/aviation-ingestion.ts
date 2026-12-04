import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { z } from 'zod';

const sourceType = z.enum([
  'manufacturer',
  'regulator',
  'operator',
  'inspection',
  'public_listing',
  'verified_transaction',
  'internal_review',
  'other',
]);

const fieldKey = z.string().trim().regex(/^[a-z][a-z0-9_]*$/).max(100);

export const aviationSpecificationBatchSchema = z.object({
  manufacturer: z.object({
    name: z.string().trim().min(1).max(160),
  }).strict(),
  family: z.object({
    name: z.string().trim().min(1).max(160),
  }).strict(),
  model: z.object({
    name: z.string().trim().min(1).max(160),
    modelCode: z.string().trim().min(1).max(64).optional(),
  }).strict(),
  variant: z.object({
    name: z.string().trim().min(1).max(160),
    variantCode: z.string().trim().min(1).max(64).optional(),
  }).strict(),
  source: z.object({
    name: z.string().trim().min(1).max(200),
    sourceType,
    sourceUrl: z.string().url().refine((value) => new URL(value).protocol === 'https:'),
    publisher: z.string().trim().min(1).max(200),
    revisionLabel: z.string().trim().min(1).max(100),
    documentFile: z.string().trim().min(1),
    publishedAt: z.iso.date().optional(),
    retrievedAt: z.string().datetime({ offset: true }),
    contentSha256: z.string().regex(/^[a-f0-9]{64}$/i),
    notes: z.string().max(10000).optional(),
  }).strict(),
  requiredFields: z.array(z.object({
    fieldKey,
    unit: z.string().trim().max(32).nullable().optional(),
  }).strict()).default([]),
  specifications: z.array(z.object({
    fieldKey,
    value: z.string().min(1).max(10000),
    unit: z.string().trim().max(32).nullable().optional(),
    verificationStatus: z.enum(['pending', 'verified', 'disputed', 'rejected']).default('pending'),
    verifiedBy: z.string().trim().min(1).max(255).optional(),
    verifiedAt: z.string().datetime({ offset: true }).optional(),
  }).strict()).min(1),
}).strict().superRefine((batch, context) => {
  for (const [label, fields] of [
    ['requiredFields', batch.requiredFields],
    ['specifications', batch.specifications],
  ] as const) {
    const seen = new Set<string>();
    fields.forEach((field, index) => {
      if (seen.has(field.fieldKey)) {
        context.addIssue({
          code: 'custom',
          path: [label, index, 'fieldKey'],
          message: 'Field keys must be unique within the batch.',
        });
      }
      seen.add(field.fieldKey);
    });
  }

  const requiredUnits = new Map(
    batch.requiredFields.map((field) => [field.fieldKey, field.unit ?? null]),
  );
  batch.specifications.forEach((field, index) => {
    const requiredUnit = requiredUnits.get(field.fieldKey);
    if (requiredUnits.has(field.fieldKey) && requiredUnit !== (field.unit ?? null)) {
      context.addIssue({
        code: 'custom',
        path: ['specifications', index, 'unit'],
        message: 'Specification unit must match the configured required-field unit.',
      });
    }
    if (field.verificationStatus === 'verified' && (!field.verifiedBy || !field.verifiedAt)) {
      context.addIssue({
        code: 'custom',
        path: ['specifications', index, 'verificationStatus'],
        message: 'Verified values require a verifier and verification timestamp.',
      });
    }
  });
});

export type AviationSpecificationBatch = z.infer<typeof aviationSpecificationBatchSchema>;

export function parseAviationSpecificationBatch(input: unknown): AviationSpecificationBatch {
  return aviationSpecificationBatchSchema.parse(input);
}

export async function verifyAviationSourceDocument(
  batchDirectory: string,
  documentFile: string,
  expectedHash: string,
): Promise<void> {
  if (isAbsolute(documentFile)) {
    throw new Error('The evidence file path must be relative to the import batch.');
  }

  const directory = await realpath(batchDirectory);
  const requestedFile = resolve(directory, documentFile);
  const requestedPath = relative(directory, requestedFile);
  if (requestedPath === '..' || requestedPath.startsWith(`..${sep}`) || isAbsolute(requestedPath)) {
    throw new Error('The evidence file must be inside the import batch directory.');
  }

  const evidenceFile = await realpath(requestedFile);
  const evidencePath = relative(directory, evidenceFile);
  if (evidencePath === '..' || evidencePath.startsWith(`..${sep}`) || isAbsolute(evidencePath)) {
    throw new Error('The evidence file must be inside the import batch directory.');
  }

  const actualHash = createHash('sha256').update(await readFile(evidenceFile)).digest('hex');
  if (actualHash !== expectedHash.toLowerCase()) {
    throw new Error('Evidence file SHA-256 does not match the declared source revision hash.');
  }
}
