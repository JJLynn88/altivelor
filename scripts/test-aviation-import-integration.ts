import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import mysql, { type Connection, type RowDataPacket } from 'mysql2/promise';

const databaseHost = process.env.DB_HOST;
const databasePort = Number(process.env.DB_PORT);
const rootPassword = process.env.MYSQL_ROOT_PASSWORD;

if (!databaseHost || !Number.isInteger(databasePort) || !rootPassword) {
  throw new Error(
    'Set DB_HOST, DB_PORT, and MYSQL_ROOT_PASSWORD to run disposable MySQL importer integration tests.',
  );
}

const projectRoot = process.cwd();
const databaseName = `altivelor_import_test_${randomBytes(8).toString('hex')}`;
const fixtureRoot = await mkdtemp(join(tmpdir(), 'altivelor-aviation-import-'));
const batchDirectory = join(fixtureRoot, 'batch');

let adminConnection: Connection | undefined;
let databaseCreated = false;

type BatchOptions = {
  manufacturerName?: string;
  familyName?: string;
  modelName?: string;
  variantName?: string;
  sourceBody?: string;
  revisionLabel?: string;
  fieldValue?: string;
  additionalRequiredFields?: string[];
  declaredHash?: string;
  documentFile?: string;
};

async function writeBatch(fileName: string, options: BatchOptions = {}): Promise<string> {
  const sourceBody = options.sourceBody ?? 'Synthetic integration evidence revision one.\n';
  const evidenceName = `${fileName}.txt`;
  await writeFile(join(batchDirectory, evidenceName), sourceBody);
  const batch = {
    manufacturer: { name: options.manufacturerName ?? 'Synthetic Test Manufacturer' },
    family: { name: options.familyName ?? 'Synthetic Integration Family' },
    model: { name: options.modelName ?? 'Synthetic Fixture Model' },
    variant: { name: options.variantName ?? 'Synthetic Fixture Variant' },
    source: {
      name: 'Synthetic Integration Evidence',
      sourceType: 'manufacturer',
      sourceUrl: 'https://example.invalid/synthetic-evidence',
      publisher: 'Synthetic Test Publisher',
      revisionLabel: options.revisionLabel ?? 'synthetic-revision-1',
      documentFile: options.documentFile ?? evidenceName,
      retrievedAt: '2026-01-01T12:00:00Z',
      contentSha256: options.declaredHash
        ?? createHash('sha256').update(sourceBody).digest('hex'),
    },
    requiredFields: [
      { fieldKey: 'synthetic_fixture_metric', unit: 'synthetic_units' },
      ...(options.additionalRequiredFields ?? []).map((fieldKey) => ({ fieldKey })),
    ],
    specifications: [{
      fieldKey: 'synthetic_fixture_metric',
      value: options.fieldValue ?? 'synthetic-value-1',
      unit: 'synthetic_units',
    }],
  };
  const batchPath = join(batchDirectory, `${fileName}.json`);
  await writeFile(batchPath, JSON.stringify(batch, null, 2));
  return batchPath;
}

function runCommand(
  command: string,
  args: string[],
  environment: NodeJS.ProcessEnv,
): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: projectRoot,
      env: environment,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

function databaseEnvironment(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    DB_NAME: databaseName,
    DB_USER: process.env.MYSQL_ROOT_USER ?? 'root',
    DB_PASSWORD: rootPassword,
  };
}

async function runMigration(): Promise<void> {
  const result = await runCommand('npm', ['run', 'db:migrate'], databaseEnvironment());
  assert.equal(
    result.code,
    0,
    `Disposable MySQL migrations failed.\n${result.stdout}\n${result.stderr}`,
  );
}

async function importBatch(batchPath: string): Promise<Record<string, unknown>> {
  const result = await runCommand(
    process.execPath,
    [
      '--env-file-if-exists=.env',
      '--import',
      'tsx',
      'scripts/import-aviation-specifications.ts',
      batchPath,
    ],
    { ...databaseEnvironment(), DB_NAME: databaseName },
  );
  assert.equal(result.code, 0, `Importer failed.\n${result.stdout}\n${result.stderr}`);
  const output = result.stdout.trim().split('\n').at(-1);
  assert.ok(output, 'Importer did not emit a result.');
  return JSON.parse(output) as Record<string, unknown>;
}

async function expectImportFailure(batchPath: string, expectedMessage: RegExp): Promise<void> {
  const result = await runCommand(
    process.execPath,
    [
      '--env-file-if-exists=.env',
      '--import',
      'tsx',
      'scripts/import-aviation-specifications.ts',
      batchPath,
    ],
    databaseEnvironment(),
  );
  assert.notEqual(result.code, 0, `Expected importer failure, got:\n${result.stdout}`);
  assert.match(result.stderr, expectedMessage);
}

async function tableCounts(connection: Connection): Promise<Record<string, number>> {
  const tables = [
    'av_manufacturers',
    'av_families',
    'av_models',
    'av_variants',
    'av_sources',
    'av_source_revisions',
    'av_required_spec_fields',
    'av_specification_values',
  ];
  const counts: Record<string, number> = {};
  for (const table of tables) {
    const [rows] = await connection.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS count FROM \`${table}\``,
    );
    counts[table] = Number(rows[0]?.count ?? 0);
  }
  return counts;
}

try {
  await mkdir(batchDirectory);
  adminConnection = await mysql.createConnection({
    host: databaseHost,
    port: databasePort,
    user: process.env.MYSQL_ROOT_USER ?? 'root',
    password: rootPassword,
    ssl: { rejectUnauthorized: false },
  });
  await adminConnection.query(
    `CREATE DATABASE \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  databaseCreated = true;

  await runMigration();
  const testConnection = await mysql.createConnection({
    host: databaseHost,
    port: databasePort,
    user: process.env.MYSQL_ROOT_USER ?? 'root',
    password: rootPassword,
    database: databaseName,
    ssl: { rejectUnauthorized: false },
  });

  try {
    const firstBatch = await writeBatch('revision-one');
    const firstResult = await importBatch(firstBatch);
    assert.equal(firstResult.insertedValues, 1);
    assert.equal(firstResult.unchangedValues, 0);

    const duplicateResult = await importBatch(firstBatch);
    assert.equal(duplicateResult.insertedValues, 0);
    assert.equal(duplicateResult.unchangedValues, 1);

    const nextRevision = await writeBatch('revision-two', {
      sourceBody: 'Synthetic integration evidence revision two.\n',
      revisionLabel: 'synthetic-revision-2',
      fieldValue: 'synthetic-value-2',
    });
    const nextRevisionResult = await importBatch(nextRevision);
    assert.equal(nextRevisionResult.insertedValues, 1);

    const [history] = await testConnection.query<RowDataPacket[]>(
      `SELECT value, revision, is_current, verification_status
       FROM av_specification_values
       ORDER BY revision`,
    );
    assert.deepEqual(
      history.map((row) => ({
        value: row.value,
        revision: Number(row.revision),
        isCurrent: Number(row.is_current),
        status: row.verification_status,
      })),
      [
        { value: 'synthetic-value-1', revision: 1, isCurrent: 0, status: 'pending' },
        { value: 'synthetic-value-2', revision: 2, isCurrent: 1, status: 'pending' },
      ],
    );

    const beforeConflicts = await tableCounts(testConnection);
    const conflictingLabel = await writeBatch('conflicting-label', {
      manufacturerName: 'Synthetic Rollback Manufacturer',
      familyName: 'Synthetic Rollback Family',
      modelName: 'Synthetic Rollback Model',
      variantName: 'Synthetic Rollback Variant',
      sourceBody: 'Synthetic conflicting source label evidence.\n',
      revisionLabel: 'synthetic-revision-1',
    });
    await expectImportFailure(conflictingLabel, /Source revision label conflicts/);
    assert.deepEqual(await tableCounts(testConnection), beforeConflicts);

    const conflictingValue = await writeBatch('conflicting-value', {
      fieldValue: 'synthetic-conflicting-value',
      additionalRequiredFields: ['rollback_probe'],
    });
    await expectImportFailure(conflictingValue, /conflicts with an existing source revision/);
    assert.deepEqual(await tableCounts(testConnection), beforeConflicts);

    const wrongHash = await writeBatch('invalid-hash', {
      manufacturerName: 'Synthetic Invalid Hash Manufacturer',
      declaredHash: '0'.repeat(64),
    });
    await expectImportFailure(wrongHash, /SHA-256 does not match/);
    assert.deepEqual(await tableCounts(testConnection), beforeConflicts);

    const outsideEvidencePath = join(fixtureRoot, 'outside-evidence.txt');
    const outsideEvidence = 'Synthetic evidence deliberately outside the batch.\n';
    await writeFile(outsideEvidencePath, outsideEvidence);
    const outsideEvidenceBatch = await writeBatch('outside-evidence', {
      manufacturerName: 'Synthetic Outside Path Manufacturer',
      sourceBody: outsideEvidence,
      documentFile: '../outside-evidence.txt',
    });
    await expectImportFailure(outsideEvidenceBatch, /inside the import batch directory/);
    assert.deepEqual(await tableCounts(testConnection), beforeConflicts);
  } finally {
    await testConnection.end();
  }

  console.log('Aviation importer MySQL integration passed; disposable schema and fixtures will be removed.');
} finally {
  try {
    if (adminConnection) {
      try {
        if (databaseCreated) {
          await adminConnection.query(`DROP DATABASE \`${databaseName}\``);
        }
      } finally {
        await adminConnection.end();
      }
    }
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
}
