import { createHash, randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { sessionCookie } from './auth-client.js';
import type { CurrentHarness } from './auth-harness.js';

const responseSchema = z.strictObject({
  user: z.strictObject({
    id: z.uuidv7(),
    email: z.email(),
    displayName: z.string(),
  }),
});

export function registerSessionCases(current: CurrentHarness): void {
  it('uses a real user, an HttpOnly cookie and a stored token hash', async () => {
    const { client, fixtures, account } = current();
    const reply = await client.signIn({
      email: ` ${account.email.toUpperCase()} `,
      password: account.password,
    });
    const cookie = sessionCookie(reply);
    const header = reply.headers
      .getSetCookie()
      .find((value) => value.startsWith('seatlab.sid='));
    expect(Boolean(header?.includes('HttpOnly'))).toBe(true);
    expect(Boolean(header?.includes('SameSite=Lax'))).toBe(true);
    expect(Boolean(header?.includes('Path=/'))).toBe(true);
    expect(Boolean(header?.includes('Secure'))).toBe(false); // Local HTTP only.
    expect(reply.headers.get('Cache-Control')).toBe('no-store');
    expect(responseSchema.safeParse(reply.body).success).toBe(true);
    const body = responseSchema.parse(reply.body);
    expect(body.user).toEqual({
      id: account.id,
      email: account.email,
      displayName: account.displayName,
    });

    const token = cookie.slice(cookie.indexOf('=') + 1);
    const stored = await fixtures.session(account.id);
    expect(stored?.user_id).toBe(account.id);
    // Boolean assertions avoid printing a live bearer secret on test failure.
    expect(stored?.token_hash === token).toBe(false);
    expect(
      stored?.token_hash ===
        createHash('sha256').update(token).digest('base64url'),
    ).toBe(true);
    const me = await client.request('GET', '/auth/me', { cookie });
    expect(me.status).toBe(200);
    expect(me.body).toEqual(body);
    expect(me.headers.get('Cache-Control')).toBe('no-store');
  });

  it('returns the same generic 401 for a wrong password and an unknown email', async () => {
    const { client, account } = current();
    const wrong = await client.signIn({
      email: account.email,
      password: 'wrong-password-for-this-test',
    });
    const missing = await client.signIn({
      email: `missing-${randomUUID()}@seatlab.test`,
      password: 'wrong-password-for-this-test',
    });
    expect(wrong.status).toBe(401);
    expect(missing.status).toBe(401);
    expect(wrong.body).toEqual(missing.body);
    expect(wrong.body).toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
    expect(wrong.headers.getSetCookie()).toHaveLength(0);
    expect(missing.headers.getSetCookie()).toHaveLength(0);
  });

  it('rejects absent or tampered cookies and does not accept a Bearer substitute', async () => {
    const { client, account } = current();
    expect((await client.request('GET', '/auth/me')).status).toBe(401);
    const tampered = await client.request('GET', '/auth/me', {
      cookie: `seatlab.sid=${'a'.repeat(43)}`,
    });
    expect(tampered.status).toBe(401);
    const cookie = sessionCookie(await client.signIn(account));
    const token = cookie.slice(cookie.indexOf('=') + 1);
    const bearerOnly = await client.request('GET', '/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(bearerOnly.status).toBe(401);
  });

  it('revokes the server session and permits repeated sign-out', async () => {
    const { client, fixtures, account } = current();
    const cookie = sessionCookie(await client.signIn(account));
    const out = await client.request('POST', '/auth/sign-out', { cookie });
    expect(out.status).toBe(204);
    expect(out.body).toBeUndefined();
    expect(
      out.headers
        .getSetCookie()
        .some((value) => value.startsWith('seatlab.sid=;')),
    ).toBe(true);
    expect(await fixtures.session(account.id)).toBeUndefined();
    expect((await client.request('GET', '/auth/me', { cookie })).status).toBe(
      401,
    );
    expect(
      (await client.request('POST', '/auth/sign-out', { cookie })).status,
    ).toBe(204);
    expect((await client.request('POST', '/auth/sign-out')).status).toBe(204);
  });
}
