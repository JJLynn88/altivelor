import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface DatabaseCredentials {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

const DATABASE_ENV_KEYS = [
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD (or DB_PASS)',
  'DB_NAME',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePort(value: unknown, source: string): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${source} must be an integer between 1 and 65535`);
  }
  return port;
}

function getEnvironmentCredentials(environment: NodeJS.ProcessEnv): DatabaseCredentials | null {
  const password = environment.DB_PASSWORD ?? environment.DB_PASS;
  const directValues = [
    environment.DB_HOST,
    environment.DB_PORT,
    environment.DB_USER,
    password,
    environment.DB_NAME,
  ];
  const hasEnvironmentConfig = directValues.some((value) => value !== undefined);

  if (!hasEnvironmentConfig) return null;

  if (
    environment.DB_PASSWORD !== undefined &&
    environment.DB_PASS !== undefined &&
    environment.DB_PASSWORD !== environment.DB_PASS
  ) {
    throw new Error('Set only one of DB_PASSWORD or DB_PASS, or ensure they match');
  }

  const missing = DATABASE_ENV_KEYS.filter((key) => {
    if (key === 'DB_PASSWORD (or DB_PASS)') return !password;
    return !environment[key];
  });
  if (missing.length > 0) {
    throw new Error(`Missing database environment variables: ${missing.join(', ')}`);
  }

  return {
    host: environment.DB_HOST!,
    port: parsePort(environment.DB_PORT, 'DB_PORT'),
    user: environment.DB_USER!,
    password: password!,
    database: environment.DB_NAME!,
  };
}

function getLegacyCredentials(environment: NodeJS.ProcessEnv): DatabaseCredentials {
  const configPath = join(environment.NOMAD_TASK_DIR || '/local', 'config.json');
  if (!existsSync(configPath)) {
    throw new Error(
      `Database configuration is missing. Set ${DATABASE_ENV_KEYS.join(', ')} or provide the legacy file at ${configPath}`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(configPath, 'utf-8'));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse legacy database configuration at ${configPath}: invalid JSON`);
    }
    throw error;
  }

  const config = isRecord(parsed) ? parsed : null;
  const database = config && isRecord(config.DATABASE) ? config.DATABASE : null;
  const credentials =
    database && isRecord(database.VALUE) ? database.VALUE : null;

  if (!credentials) {
    throw new Error('Invalid legacy database configuration: DATABASE.VALUE not found');
  }

  const host = credentials.HOST;
  const user = credentials.USERNAME;
  const password = credentials.PASSWORD;
  const name = credentials.NAME;
  const port = credentials.PORT;
  if (
    typeof host !== 'string' || !host.trim() ||
    typeof user !== 'string' || !user.trim() ||
    typeof password !== 'string' || !password ||
    typeof name !== 'string' || !name.trim()
  ) {
    throw new Error('Invalid legacy database configuration: required values are missing');
  }

  return {
    host,
    port: parsePort(port, 'Legacy database port'),
    user,
    password,
    database: name,
  };
}

/**
 * Prefer portable DB_* environment variables. NOMAD_TASK_DIR/config.json is
 * retained as a fallback for existing deployments while they migrate.
 */
export function getDatabaseCredentials(environment: NodeJS.ProcessEnv = process.env): DatabaseCredentials {
  return getEnvironmentCredentials(environment) ?? getLegacyCredentials(environment);
}
