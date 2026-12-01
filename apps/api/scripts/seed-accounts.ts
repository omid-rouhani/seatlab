import 'reflect-metadata';
import { PasswordHasher } from '@nestjs/authentication';
import { config } from 'dotenv';
import { and, eq, isNull } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { databaseUrlSchema } from '../src/database/environment.schema.js';
import { users } from '../src/database/auth.schema.js';

config({ path: ['.env.auth-seed', '.env.migration'], quiet: true });

const input = z
  .object({
    NODE_ENV: z.enum(['development', 'test']),
    MIGRATION_DATABASE_URL: databaseUrlSchema,
    SEED_CUSTOMER_A_PASSWORD: z.string().min(15).max(128),
    SEED_CUSTOMER_B_PASSWORD: z.string().min(15).max(128),
  })
  .parse(process.env);

const accounts = [
  {
    id: '019ad0b7-7900-7000-8000-000000000001',
    password: input.SEED_CUSTOMER_A_PASSWORD,
  },
  {
    id: '019ad0b7-7900-7000-8000-000000000002',
    password: input.SEED_CUSTOMER_B_PASSWORD,
  },
] as const;

const db = drizzle({
  connection: {
    connectionString: input.MIGRATION_DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 2_000,
    statement_timeout: 3_000,
  },
});
const passwords = new PasswordHasher();

db.$client.on('error', () => {
  console.error('Account seed database connection failed');
  process.exitCode = 1;
});

try {
  for (const account of accounts) {
    const [existing] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, account.id));
    if (!existing)
      throw new Error('Run the auth migration before seeding accounts');
    if (existing.passwordHash !== null) {
      console.info({ id: account.id, status: 'unchanged' });
      continue;
    }

    // Hash outside a transaction; no database row lock is held during scrypt.
    const passwordHash = await passwords.hash(account.password);
    const changed = await db
      .update(users)
      .set({ passwordHash, enabled: true })
      .where(and(eq(users.id, account.id), isNull(users.passwordHash)))
      .returning({ id: users.id });
    console.info({
      id: account.id,
      status: changed.length ? 'enabled' : 'unchanged',
    });
  }
} catch {
  // A driver error may contain SQL parameters; never log credential hashes.
  console.error(
    'Account seed failed. Check migrations, connectivity, and seed configuration.',
  );
  process.exitCode = 1;
} finally {
  await db.$client.end();
}
