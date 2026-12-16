import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = String(process.env.DATABASE_URL || '').trim();
if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set in environment variables for Neon Drizzle Kit.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle-neon',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: {
    url: databaseUrl,
  },
  verbose: true,
});
