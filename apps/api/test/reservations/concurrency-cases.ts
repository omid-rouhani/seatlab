import { expect, it } from 'vitest';
import { expectDomainFailure, expectSuccess } from './assertions.js';
import type { ReservationHarness } from './harness.js';

export function registerConcurrencyCases(harness: ReservationHarness): void {
  const fixtures = harness.fixtures;

  it('sells one seat once across two API instances and 20 distinct keys', async () => {
    const id = await fixtures.workshop();
    const replies = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        harness.reserve(id, { key: fixtures.key(), instance: index % 2 }),
      ),
    );
    expect(replies.filter((reply) => reply.status === 201)).toHaveLength(1);
    expect(replies.filter((reply) => reply.status === 409)).toHaveLength(19);
    for (const reply of replies) {
      if (reply.status === 201) expectSuccess(reply, id);
      else expectDomainFailure(reply, 409, 'INSUFFICIENT_CAPACITY', false);
    }
    expect(await fixtures.state(id)).toEqual({
      available: 0,
      reservations: 1,
      quantity: 1,
    });
    expect(await fixtures.receiptCount()).toBe(20);
  });

  it('replays one committed reservation for 20 concurrent uses of one key', async () => {
    const id = await fixtures.workshop();
    const key = fixtures.key();
    const replies = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        harness.reserve(id, { key, instance: index % 2 }),
      ),
    );
    const original = expectSuccess(replies[0], id);
    for (const reply of replies)
      expect(expectSuccess(reply, id)).toEqual(original);
    expect(
      replies.filter(
        (reply) => reply.headers.get('Idempotency-Replayed') === 'false',
      ),
    ).toHaveLength(1);
    expect(
      replies.filter(
        (reply) => reply.headers.get('Idempotency-Replayed') === 'true',
      ),
    ).toHaveLength(19);
    expect(await fixtures.state(id)).toEqual({
      available: 0,
      reservations: 1,
      quantity: 1,
    });
    expect(await fixtures.receiptCount()).toBe(1);
  });

  it('scopes the same key separately for two authenticated actors', async () => {
    const id = await fixtures.workshop(2);
    const key = fixtures.key();
    const [a, b] = await Promise.all([
      harness.reserve(id, { key, cookie: harness.cookies.a, instance: 0 }),
      harness.reserve(id, { key, cookie: harness.cookies.b, instance: 1 }),
    ]);
    const first = expectSuccess(a, id);
    const second = expectSuccess(b, id);
    expect(first.id).not.toBe(second.id);
    expect(a.headers.get('Idempotency-Replayed')).toBe('false');
    expect(b.headers.get('Idempotency-Replayed')).toBe('false');
    expect(await fixtures.state(id)).toEqual({
      available: 0,
      reservations: 2,
      quantity: 2,
    });
    expect(await fixtures.receiptCount()).toBe(2);
  });
}
