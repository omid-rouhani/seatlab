import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { Client } from 'pg';

export interface BookingState {
  available: number;
  reservations: number;
  quantity: number;
  receipts: number;
  sessions: number;
}

export interface BookingFixture {
  actorId: string;
  workshopId: string;
  title: string;
  email: string;
  password: string;
  state: () => Promise<BookingState>;
  cleanup: () => Promise<void>;
}

export async function createBookingFixture(): Promise<BookingFixture> {
  const [migration, seed] = await Promise.all([
    readFile(new URL('../../apps/api/.env.migration', import.meta.url), 'utf8').then(parseEnv),
    readFile(new URL('../../apps/api/.env.auth-seed', import.meta.url), 'utf8').then(parseEnv),
  ]);
  const password = seed.SEED_CUSTOMER_A_PASSWORD;
  if (
    !migration.MIGRATION_DATABASE_URL ||
    !password ||
    (seed.NODE_ENV !== 'development' && seed.NODE_ENV !== 'test')
  ) {
    throw new Error('Browser tests require local migration and development seed configuration');
  }
  const database = new Client({
    connectionString: migration.MIGRATION_DATABASE_URL,
    application_name: 'seatlab-browser-test',
    connectionTimeoutMillis: 5_000,
    statement_timeout: 5_000,
  });
  database.on('error', () => console.error('Browser fixture database connection failed'));
  await database.connect();
  const email = `browser-${randomUUID()}@seatlab.test`;
  const title = 'Browser booking verification';
  let actorId: string;
  let workshopId: string;
  try {
    await database.query('BEGIN');
    // Reuse the existing development hash without repeatedly running scrypt in setup.
    const actor = await database.query<{ id: string }>(
      `INSERT INTO app.users (email, display_name, password_hash, enabled)
       SELECT $1, 'Browser visitor', password_hash, true FROM app.users
       WHERE email = 'customer-a@seatlab.test' AND enabled = true
       RETURNING id`,
      [email],
    );
    if (!actor.rows[0]) throw new Error('Development account seed is missing');
    actorId = actor.rows[0].id;
    const workshop = await database.query<{ id: string }>(
      `INSERT INTO app.workshops (slug, title, capacity, available)
       VALUES ($1, $2, 3, 3) RETURNING id`,
      [`browser-${randomUUID()}`, title],
    );
    if (!workshop.rows[0]) throw new Error('Workshop fixture was not created');
    workshopId = workshop.rows[0].id;
    await database.query('COMMIT');
  } catch {
    await database.query('ROLLBACK');
    await database.end();
    throw new Error('Browser fixture setup failed; check migrations and development account seed');
  }

  return {
    actorId,
    workshopId,
    title,
    email,
    password,
    async state() {
      const result = await database.query<BookingState>(
        `SELECT available,
          (SELECT count(*)::int FROM app.reservations WHERE actor_id = $2) AS reservations,
          (SELECT coalesce(sum(quantity), 0)::int FROM app.reservations WHERE actor_id = $2) AS quantity,
          (SELECT count(*)::int FROM app.idempotency_requests WHERE actor_id = $2) AS receipts,
          (SELECT count(*)::int FROM app.auth_sessions WHERE user_id = $2) AS sessions
         FROM app.workshops WHERE id = $1`,
        [workshopId, actorId],
      );
      if (!result.rows[0]) throw new Error('Workshop fixture is no longer available');
      return result.rows[0];
    },
    async cleanup() {
      try {
        await database.query('BEGIN');
        // Every deletion is scoped to IDs created by this fixture.
        await database.query('DELETE FROM app.reservations WHERE actor_id = $1', [actorId]);
        await database.query('DELETE FROM app.idempotency_requests WHERE actor_id = $1', [actorId]);
        await database.query('DELETE FROM app.users WHERE id = $1', [actorId]);
        await database.query('DELETE FROM app.workshops WHERE id = $1', [workshopId]);
        await database.query('COMMIT');
      } catch {
        await database.query('ROLLBACK');
        throw new Error('Browser fixture cleanup failed; only isolated fixture data was targeted');
      } finally {
        await database.end();
      }
    },
  };
}
