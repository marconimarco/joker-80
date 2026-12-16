import { drizzle as drizzleNeon, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzleNodePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import { Pool as PgPool } from 'pg';
import ws from 'ws';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: PgPool | undefined;
  var _neonPool: NeonPool | undefined;
  var _neonSchemaReadyPromise: Promise<void> | undefined;
}

export type ActiveDatabaseProvider = 'neon' | 'cloudsql';

function getNeonDatabaseUrl(): string {
  return String(process.env.DATABASE_URL || '').trim();
}

export function isNeonDatabaseActive(): boolean {
  const url = getNeonDatabaseUrl();
  return url.startsWith('postgres://') || url.startsWith('postgresql://');
}

export function getActiveDatabaseProvider(): ActiveDatabaseProvider {
  return isNeonDatabaseActive() ? 'neon' : 'cloudsql';
}

export function getNeonPool(): NeonPool {
  const connectionString = getNeonDatabaseUrl();
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  if (!global._neonPool) {
    neonConfig.webSocketConstructor = ws;
    global._neonPool = new NeonPool({
      connectionString,
      max: 10,
      connectionTimeoutMillis: 15000,
    });
    global._neonPool.on('error', (err: unknown) => {
      console.error(
        'Unexpected error on idle Neon pool client:',
        err instanceof Error ? err.message : 'unknown'
      );
    });
  }
  return global._neonPool;
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new PgPool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', err => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

let _neonDbInstance: NeonDatabase<typeof schema> | undefined;
let _pgDbInstance: NodePgDatabase<typeof schema> | undefined;

function createUnifiedDbProxy(): NodePgDatabase<typeof schema> {
  if (isNeonDatabaseActive()) {
    if (!_neonDbInstance) {
      _neonDbInstance = drizzleNeon(getNeonPool(), { schema });
    }
    return _neonDbInstance as unknown as NodePgDatabase<typeof schema>;
  }
  if (!_pgDbInstance) {
    _pgDbInstance = drizzleNodePg(createPool(), { schema });
  }
  return _pgDbInstance;
}

export const db: NodePgDatabase<typeof schema> = createUnifiedDbProxy();
