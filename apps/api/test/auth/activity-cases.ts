import { expect, it } from 'vitest';
import { SessionStore } from '../../src/auth/session-store.js';
import { sessionCookie } from './auth-client.js';
import type { CurrentHarness } from './auth-harness.js';

export function registerActivityCases(current: CurrentHarness): void {
  it('keeps touches monotonic and cannot recreate a revoked session', async () => {
    const { app, client, fixtures, account } = current();
    const cookie = sessionCookie(await client.signIn(account));
    const record = await fixtures.session(account.id);
    if (!record) throw new Error('Sign-in did not persist a session');
    const store = app.get(SessionStore);

    // Set a known baseline, then apply captured request times out of order.
    await fixtures.owner.query(
      `UPDATE app.auth_sessions
       SET last_active_at = now() - interval '2 minutes'
       WHERE user_id = $1`,
      [account.id],
    );
    const newer = new Date();
    const older = new Date(newer.getTime() - 1_000);
    await store.touchSession(record.token_hash, newer);
    await store.touchSession(record.token_hash, older);
    const result = await fixtures.owner.query<{ last_active_at: Date }>(
      'SELECT last_active_at FROM app.auth_sessions WHERE user_id = $1',
      [account.id],
    );
    expect(result.rows[0].last_active_at.toISOString()).toBe(
      newer.toISOString(),
    );

    const out = await client.request('POST', '/auth/sign-out', { cookie });
    expect(out.status).toBe(204);
    // A request authorized before sign-out may still complete its activity touch.
    await store.touchSession(record.token_hash, new Date());
    expect(await fixtures.session(account.id)).toBeUndefined();
    expect((await client.request('GET', '/auth/me', { cookie })).status).toBe(
      401,
    );
  });
}
