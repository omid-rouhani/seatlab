import { expect, it, vi } from 'vitest';
import { CredentialsService } from '../../src/auth/credentials.service.js';
import { sessionCookie } from './auth-client.js';
import type { CurrentHarness } from './auth-harness.js';

export function registerCsrfCases(current: CurrentHarness): void {
  it('rejects cross-origin writes with a valid cookie before changing inventory', async () => {
    const { client, fixtures, account } = current();
    const cookie = sessionCookie(await client.signIn(account));
    const workshop = await fixtures.reservations.workshop();
    const key = fixtures.reservations.key();
    const rejected = [
      { origin: 'https://attacker.invalid' },
      { origin: 'null' },
      { origin: null, site: 'cross-site' },
      { origin: 'https://attacker.invalid', site: 'same-site' },
    ];
    for (const metadata of rejected) {
      const reply = await client.request(
        'POST',
        `/workshops/${workshop}/reservations`,
        {
          ...metadata,
          cookie,
          body: { quantity: 1 },
          headers: { 'Idempotency-Key': key },
        },
      );
      expect(reply.status).toBe(403);
    }
    expect(await fixtures.reservations.state(workshop)).toEqual({
      available: 1,
      reservations: 0,
      quantity: 0,
    });
    expect(await fixtures.reservations.receiptCount()).toBe(0);
    const allowed = await client.request(
      'POST',
      `/workshops/${workshop}/reservations`,
      {
        cookie,
        body: { quantity: 1 },
        headers: { 'Idempotency-Key': key },
      },
    );
    expect(allowed.status).toBe(201);
  });

  it('rejects login CSRF before checking credentials', async () => {
    const { app, client, account } = current();
    const verify = vi.spyOn(app.get(CredentialsService), 'verify');
    try {
      const reply = await client.request('POST', '/auth/sign-in', {
        origin: 'https://attacker.invalid',
        body: { email: account.email, password: account.password },
      });
      expect(reply.status).toBe(403);
      expect(verify.mock.calls.length).toBe(0);
    } finally {
      verify.mockRestore();
    }
  });

  it('allows an authenticated non-browser request without either browser-origin header', async () => {
    const { client, account } = current();
    const cookie = sessionCookie(await client.signIn(account));
    // Native protection deliberately permits clients such as Postman or a CLI.
    const reply = await client.request('POST', '/auth/sign-out', {
      cookie,
      origin: null,
    });
    expect(reply.status).toBe(204);
    expect((await client.request('GET', '/auth/me', { cookie })).status).toBe(
      401,
    );
  });
}
