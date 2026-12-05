import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  parseAviationSpecificationBatch,
  verifyAviationSourceDocument,
} from './aviation-ingestion.js';

const batch = {
  manufacturer: { name: 'Test Manufacturer' },
  family: { name: 'Test Family' },
  model: { name: 'Test Model', modelCode: 'TEST' },
  variant: { name: 'Test Variant', variantCode: 'TEST-1' },
  source: {
    name: 'Test manufacturer document',
    sourceType: 'manufacturer',
    sourceUrl: 'https://manufacturer.example/specifications',
    publisher: 'Test Publisher',
    revisionLabel: 'revision-1',
    documentFile: 'source.pdf',
    retrievedAt: '2026-01-01T12:00:00Z',
    contentSha256: 'a'.repeat(64),
  },
  requiredFields: [{ fieldKey: 'max_passengers', unit: 'passengers' }],
  specifications: [{
    fieldKey: 'max_passengers',
    value: '12',
    unit: 'passengers',
  }],
};

describe('aviation specification ingestion validation', () => {
  it('accepts source-hashed, field-level values and defaults them to pending', () => {
    const parsed = parseAviationSpecificationBatch(batch);
    expect(parsed.specifications[0].verificationStatus).toBe('pending');
    expect(parsed.source.contentSha256).toBe('a'.repeat(64));
  });

  it('rejects insecure or untraceable source revisions', () => {
    expect(() => parseAviationSpecificationBatch({
      ...batch,
      source: { ...batch.source, sourceUrl: 'http://manufacturer.example/specifications' },
    })).toThrow();
    expect(() => parseAviationSpecificationBatch({
      ...batch,
      source: { ...batch.source, contentSha256: '' },
    })).toThrow();
  });

  it('requires an attributable verifier before a field can be marked verified', () => {
    expect(() => parseAviationSpecificationBatch({
      ...batch,
      specifications: [{
        fieldKey: 'max_passengers',
        value: '12',
        verificationStatus: 'verified',
      }],
    })).toThrow(/verifier and verification timestamp/);
  });

  it('rejects duplicate field keys in one import batch', () => {
    expect(() => parseAviationSpecificationBatch({
      ...batch,
      specifications: [
        { fieldKey: 'max_passengers', value: '12' },
        { fieldKey: 'max_passengers', value: '13' },
      ],
    })).toThrow(/Field keys must be unique/);
  });

  it('verifies evidence bytes and rejects paths outside the import directory', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'altivelor-ingestion-'));
    const sourceFile = join(directory, 'source.pdf');
    const sourceBytes = Buffer.from('source evidence fixture');
    await writeFile(sourceFile, sourceBytes);
    const hash = createHash('sha256').update(await readFile(sourceFile)).digest('hex');

    try {
      await expect(verifyAviationSourceDocument(directory, 'source.pdf', hash)).resolves.toBeUndefined();
      await expect(verifyAviationSourceDocument(directory, 'source.pdf', '0'.repeat(64)))
        .rejects.toThrow(/SHA-256 does not match/);
      await expect(verifyAviationSourceDocument(directory, '../outside.pdf', hash))
        .rejects.toThrow(/inside the import batch directory/);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
