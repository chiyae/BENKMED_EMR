import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config({ path: ['.env.local', '.env'] });

const connectionString =
  process.env['DATABASE_URL_UNPOOLED'] ||
  process.env['NEON_DATABASE_URL'] ||
  process.env['DATABASE_URL'] ||
  process.env['POSTGRES_URL'];
const sqlHost = process.env['SQL_HOST'];
const sqlPort = process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : 5432;
const sqlDbName = process.env['SQL_DB_NAME'];
const user = process.env['SQL_ADMIN_USER'] || process.env['SQL_USER'];
const password = process.env['SQL_ADMIN_PASSWORD'] || process.env['SQL_PASSWORD'];

if (!connectionString) {
  if (!sqlHost) throw new Error('DATABASE_URL or SQL_HOST must be set in environment variables.');
  if (!sqlDbName) throw new Error('DATABASE_URL or SQL_DB_NAME must be set in environment variables.');
  if (!user) throw new Error('DATABASE_URL or SQL_ADMIN_USER/SQL_USER must be set in environment variables.');
  if (!password) throw new Error('DATABASE_URL or SQL_ADMIN_PASSWORD/SQL_PASSWORD must be set in environment variables.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: connectionString
    ? { url: connectionString }
    : {
        host: sqlHost!,
        port: sqlPort,
        user: user!,
        password: password!,
        database: sqlDbName!,
        ssl: process.env['SQL_SSL'] === 'true' ? { rejectUnauthorized: false } : false,
      },
  verbose: true,
});
