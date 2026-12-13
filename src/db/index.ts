import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const config: any = {
      max: 10,
      connectionTimeoutMillis: 15000,
    };

    if (process.env.DATABASE_URL) {
      config.connectionString = process.env.DATABASE_URL;
    } else {
      config.host = process.env.SQL_HOST || 'localhost';
      config.port = process.env.SQL_PORT ? parseInt(process.env.SQL_PORT, 10) : 5432;
      config.user = process.env.SQL_USER || process.env.SQL_ADMIN_USER || 'postgres';
      config.password = process.env.SQL_PASSWORD || process.env.SQL_ADMIN_PASSWORD || '';
      config.database = process.env.SQL_DB_NAME || 'postgres';
    }

    global._postgresPool = new Pool(config);

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
