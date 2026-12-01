import { expect, it, vi } from 'vitest';
import { CredentialsService } from '../../src/auth/credentials.service.js';
import type { CurrentHarness } from './auth-harness.js';

export function registerThrottleCases(current: CurrentHarness): void {
  it('blocks the eleventh IP attempt before credential verification', async () => {
    const { app, client } = current();
    const verify = vi.spyOn(app.get(CredentialsService), 'verify');
    try {
      for (let index = 0; index < 10; index += 1) {
        const reply = await client.signIn({
          email: `unknown-${index}@seatlab.test`,
          password: 'wrong-password-for-this-test',
        });
        expect(reply.status).toBe(401);
      }
      const blocked = await client.signIn({
        email: 'unknown-final@seatlab.test',
        password: 'wrong-password-for-this-test',
      });
      expect(blocked.status).toBe(429);
      expect(verify).toHaveBeenCalledTimes(10);
    } finally {
      verify.mockRestore();
    }
  }, 20_000);

  it('blocks the sixth attempt for one normalized account', async () => {
    const { app, client, account } = current();
    const verify = vi.spyOn(app.get(CredentialsService), 'verify');
    try {
      for (let index = 0; index < 5; index += 1) {
        expect(
          (
            await client.signIn({
              email: account.email,
              password: 'wrong-password-for-this-test',
            })
          ).status,
        ).toBe(401);
      }
      const blocked = await client.signIn({
        email: account.email.toUpperCase(),
        password: account.password,
      });
      expect(blocked.status).toBe(429);
      expect(verify).toHaveBeenCalledTimes(5);
    } finally {
      verify.mockRestore();
    }
  }, 20_000);
}
