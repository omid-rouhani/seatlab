import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { z } from 'zod';

export interface TestCredentials {
  email: string;
  password: string;
}

export function readAuthTestConfig() {
  const read = (name: string) =>
    parse(readFileSync(new URL(`../../${name}`, import.meta.url)));
  const runtime = read('.env');
  const migration = read('.env.migration');
  const seed = read('.env.auth-seed');
  // Reading the owner's URL must not replace the API's restricted runtime URL.
  return {
    origin: z.url().parse(runtime.WEB_ORIGIN),
    ownerUrl: z.url().parse(migration.MIGRATION_DATABASE_URL),
    customers: {
      a: {
        email: 'customer-a@seatlab.test',
        password: z.string().min(15).parse(seed.SEED_CUSTOMER_A_PASSWORD),
      },
      b: {
        email: 'customer-b@seatlab.test',
        password: z.string().min(15).parse(seed.SEED_CUSTOMER_B_PASSWORD),
      },
    },
  };
}
