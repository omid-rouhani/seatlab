import { expect, it } from 'vitest';
import { expectDomainFailure, expectSuccess } from './assertions.js';
import type { ReservationHarness } from './harness.js';

export function registerOutcomeCases(harness: ReservationHarness): void {
  const fixtures = harness.fixtures;

  it('rejects reuse for a different quantity or workshop without changing stock', async () => {
    const firstId = await fixtures.workshop(3);
    const secondId = await fixtures.workshop(3);
    const key = fixtures.key();
    expectSuccess(await harness.reserve(firstId, { key }), firstId);
    expectDomainFailure(
      await harness.reserve(firstId, { key, body: { quantity: 2 } }),
      409,
      'IDEMPOTENCY_KEY_REUSED',
      false,
    );
    expectDomainFailure(
      await harness.reserve(secondId, { key }),
      409,
      'IDEMPOTENCY_KEY_REUSED',
      false,
    );
    expect(await fixtures.state(firstId)).toEqual({
      available: 2,
      reservations: 1,
      quantity: 1,
    });
    expect(await fixtures.state(secondId)).toEqual({
      available: 3,
      reservations: 0,
      quantity: 0,
    });
    expect(await fixtures.receiptCount()).toBe(1);
  });

  it('rejects invalid inputs and unauthenticated calls before making any claim', async () => {
    const id = await fixtures.workshop(10);
    const invalidBodies = [
      {},
      { quantity: 0 },
      { quantity: 11 },
      { quantity: 1.5 },
      { quantity: '1' },
      { quantity: 1, actorId: 'client-controlled' },
      [],
      null,
    ];
    for (const body of invalidBodies) {
      const reply = await harness.reserve(id, { key: fixtures.key(), body });
      expect(reply.status).toBe(400);
    }
    expect(
      (await harness.reserve(id, { key: fixtures.key(), cookie: null })).status,
    ).toBe(401);
    expect(
      (
        await harness.reserve(id, {
          key: fixtures.key(),
          cookie: 'seatlab.sid=invalid-test-cookie',
        })
      ).status,
    ).toBe(401);
    expect((await harness.reserve(id)).status).toBe(400); // Missing key.
    expect((await harness.reserve(id, { key: 'not-a-uuid' })).status).toBe(400);
    expect(
      (await harness.reserve('not-a-uuid', { key: fixtures.key() })).status,
    ).toBe(400);
    expect(await fixtures.receiptCount()).toBe(0);
    expect(await fixtures.state(id)).toEqual({
      available: 10,
      reservations: 0,
      quantity: 0,
    });
  });

  it('normalizes uppercase UUID paths and keys before fingerprinting', async () => {
    const id = await fixtures.workshop();
    const key = fixtures.key();
    const first = await harness.reserve(id.toUpperCase(), {
      key: key.toUpperCase(),
    });
    const replay = await harness.reserve(id, { key, instance: 1 });
    expectSuccess(first, id);
    expect(expectSuccess(replay, id)).toEqual(first.body);
    expect(first.headers.get('Idempotency-Replayed')).toBe('false');
    expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
    expect(await fixtures.state(id)).toEqual({
      available: 0,
      reservations: 1,
      quantity: 1,
    });
    expect(await fixtures.receiptCount()).toBe(1);
  });

  it('persists and replays a missing-workshop result', async () => {
    const id = await fixtures.missingWorkshopId();
    const key = fixtures.key();
    const first = await harness.reserve(id, { key });
    const replay = await harness.reserve(id, { key, instance: 1 });
    expectDomainFailure(first, 404, 'WORKSHOP_NOT_FOUND', false);
    expectDomainFailure(replay, 404, 'WORKSHOP_NOT_FOUND', true);
    expect(replay.body).toEqual(first.body);
    expect(await fixtures.receiptCount()).toBe(1);
  });

  it('replays sold-out even after restocking; a new key creates a new attempt', async () => {
    const id = await fixtures.workshop(1, 0);
    const key = fixtures.key();
    const first = await harness.reserve(id, { key });
    expectDomainFailure(first, 409, 'INSUFFICIENT_CAPACITY', false);
    await fixtures.restock(id, 1);
    const replay = await harness.reserve(id, { key, instance: 1 });
    expectDomainFailure(replay, 409, 'INSUFFICIENT_CAPACITY', true);
    expect(replay.body).toEqual(first.body);
    expect(await fixtures.state(id)).toEqual({
      available: 1,
      reservations: 0,
      quantity: 0,
    });
    expectSuccess(await harness.reserve(id, { key: fixtures.key() }), id);
    expect(await fixtures.state(id)).toEqual({
      available: 0,
      reservations: 1,
      quantity: 1,
    });
    expect(await fixtures.receiptCount()).toBe(2);
  });
}
