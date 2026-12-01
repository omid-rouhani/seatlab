import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { ReservationFixtures } from '../reservations/fixtures.js';
import type { TestCredentials } from './auth-test-config.js';

export interface TestAccount extends TestCredentials {
  id: string;
  displayName: string;
}

export class AuthFixtures {
  readonly reservations: ReservationFixtures;
  private readonly userIds = new Set<string>();

  constructor(readonly owner: Pool) {
    this.reservations = new ReservationFixtures(owner);
  }

  async account(source: TestCredentials): Promise<TestAccount> {
    const email = `auth-test-${randomUUID()}@seatlab.test`;
    const displayName = 'Isolated authentication test';
    // Clone the seeded password hash into an isolated account; no new hash cost.
    const result = await this.owner.query<{ id: string }>(
      `INSERT INTO app.users (email, display_name, password_hash, enabled)
       SELECT $1, $2, password_hash, true FROM app.users
       WHERE email = $3 AND enabled = true AND password_hash IS NOT NULL
       RETURNING id`,
      [email, displayName, source.email],
    );
    const id = result.rows[0]?.id;
    if (!id) throw new Error('Run db:seed-accounts before the auth e2e tests');
    this.userIds.add(id);
    return { id, email, displayName, password: source.password };
  }

  async session(userId: string) {
    const result = await this.owner.query<{
      token_hash: string;
      user_id: string;
    }>('SELECT token_hash, user_id FROM app.auth_sessions WHERE user_id = $1', [
      userId,
    ]);
    return result.rows[0];
  }

  async expireAbsolute(userId: string): Promise<void> {
    await this.owner.query(
      `UPDATE app.auth_sessions
       SET created_at = now() - interval '2 hours',
           expires_at = now() - interval '1 minute',
           last_active_at = now() - interval '10 minutes'
       WHERE user_id = $1`,
      [userId],
    );
  }

  async expireIdle(userId: string): Promise<void> {
    await this.owner.query(
      `UPDATE app.auth_sessions
       SET created_at = now() - interval '2 hours',
           expires_at = now() + interval '1 hour',
           last_active_at = now() - interval '31 minutes'
       WHERE user_id = $1`,
      [userId],
    );
  }

  async cleanup(): Promise<void> {
    await this.reservations.cleanup();
    // Sessions cascade from only our temporary users; seeded users remain intact.
    await this.owner.query('DELETE FROM app.users WHERE id = ANY($1::uuid[])', [
      [...this.userIds],
    ]);
    this.userIds.clear();
  }
}
