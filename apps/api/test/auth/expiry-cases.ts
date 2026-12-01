import { expect, it } from 'vitest';
import { sessionCookie } from './auth-client.js';
import type { CurrentHarness } from './auth-harness.js';

export function registerExpiryCases(current: CurrentHarness): void {
  it('rejects an absolutely expired session without waiting for wall-clock expiry', async () => {
    const { client, fixtures, account } = current();
    const cookie = sessionCookie(await client.signIn(account));
    await fixtures.expireAbsolute(account.id);
    expect((await client.request('GET', '/auth/me', { cookie })).status).toBe(
      401,
    );
  });

  it('rejects an idle session even when its absolute expiry is still in the future', async () => {
    const { client, fixtures, account } = current();
    const cookie = sessionCookie(await client.signIn(account));
    await fixtures.expireIdle(account.id);
    expect((await client.request('GET', '/auth/me', { cookie })).status).toBe(
      401,
    );
  });

  it('does not authenticate a disabled account with its previously valid cookie', async () => {
    const { client, fixtures, account } = current();
    const cookie = sessionCookie(await client.signIn(account));
    await fixtures.owner.query(
      'UPDATE app.users SET enabled = false WHERE id = $1',
      [account.id],
    );
    expect((await client.request('GET', '/auth/me', { cookie })).status).toBe(
      401,
    );
  });
}
