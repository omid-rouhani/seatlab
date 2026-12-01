import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { databaseUrlSchema } from './src/database/environment.schema.js';

config({ path: '.env.migration', quiet: true });

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
  migrations: { schema: 'drizzle' },
  dbCredentials: {
    url: databaseUrlSchema.parse(process.env.MIGRATION_DATABASE_URL),
  },
});
