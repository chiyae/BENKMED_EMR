import dotenv from 'dotenv';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

dotenv.config({ path: ['.env.local', '.env'] });

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const connectionString =
      process.env['NEON_DATABASE_URL'] || process.env['DATABASE_URL'] || process.env['POSTGRES_URL'];
    const useSsl =
      process.env['SQL_SSL'] === 'true' ||
      Boolean(connectionString && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1'));

    const poolMax = process.env['VERCEL'] ? 3 : 10;

    global._postgresPool = new Pool(
      connectionString
        ? {
            connectionString,
            ssl: useSsl ? { rejectUnauthorized: false } : undefined,
            max: poolMax,
            connectionTimeoutMillis: 15000,
          }
        : {
            host: process.env['SQL_HOST'],
            port: process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : 5432,
            user: process.env['SQL_USER'],
            password: process.env['SQL_PASSWORD'],
            database: process.env['SQL_DB_NAME'],
            ssl: useSsl ? { rejectUnauthorized: false } : undefined,
            max: poolMax,
            connectionTimeoutMillis: 15000,
          }
    );

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
