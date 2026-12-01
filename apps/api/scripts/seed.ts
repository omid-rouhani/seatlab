import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseUrlSchema } from '../src/database/environment.schema.js';
import { workshops } from '../src/database/schema.js';

config({ path: '.env.migration', quiet: true });

const db = drizzle({
  connection: {
    connectionString: databaseUrlSchema.parse(
      process.env.MIGRATION_DATABASE_URL,
    ),
    max: 1,
    connectionTimeoutMillis: 2_000,
    statement_timeout: 3_000,
  },
});

db.$client.on('error', () => {
  console.error('The seed database connection failed');
  process.exitCode = 1;
});

try {
  const inserted = await db
    .insert(workshops)
    .values({
      slug: 'postgres-concurrency',
      title: 'PostgreSQL: prevent overselling',
      capacity: 12,
      available: 12,
    })
    .onConflictDoNothing({ target: workshops.slug })
    .returning({ id: workshops.id, slug: workshops.slug });

  console.info({ inserted });
} finally {
  await db.$client.end();
}
