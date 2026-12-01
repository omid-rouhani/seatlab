import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { expectSuccess } from './assertions.js';
import type { ReservationHarness } from './harness.js';

export function registerRollbackCases(harness: ReservationHarness): void {
  const fixtures = harness.fixtures;

  it('rolls back a lock timeout and accepts the same key after the lock is released', async () => {
    const id = await fixtures.workshop();
    const key = fixtures.key();
    const lock = await fixtures.owner.connect();
    try {
      await lock.query('BEGIN');
      await lock.query(
        'UPDATE app.workshops SET available = available WHERE id = $1',
        [id],
      );
      const reply = await harness.reserve(id, { key });
      expect(reply.status).toBe(503);
      expect(reply.headers.get('Retry-After')).toBe('1');
      expect(await fixtures.receiptCount()).toBe(0);
      expect(await fixtures.state(id)).toEqual({
        available: 1,
        reservations: 0,
        quantity: 0,
      });
    } finally {
      await lock.query('ROLLBACK');
      lock.release();
    }
    expectSuccess(await harness.reserve(id, { key, instance: 1 }), id);
    expect(await fixtures.state(id)).toEqual({
      available: 0,
      reservations: 1,
      quantity: 1,
    });
    expect(await fixtures.receiptCount()).toBe(1);
  });

  it('rolls back both inventory and claim when reservation INSERT fails', async () => {
    const id = await fixtures.workshop();
    const key = fixtures.key();
    // Identifiers contain only a fixed prefix plus internally generated UUID hex.
    const name = `reservation_fail_${randomUUID().split('-').join('')}`;
    try {
      await fixtures.owner.query(`
        CREATE FUNCTION app.${name}() RETURNS trigger LANGUAGE plpgsql AS $fixture$
        BEGIN
          RAISE EXCEPTION 'Injected reservation failure' USING ERRCODE = 'P0001';
        END;
        $fixture$;
        CREATE TRIGGER ${name} BEFORE INSERT ON app.reservations
        FOR EACH ROW WHEN (NEW.workshop_id = '${id}'::uuid)
        EXECUTE FUNCTION app.${name}();
      `);
      const reply = await harness.reserve(id, { key });
      expect(reply.status).toBe(500);
      expect(await fixtures.receiptCount()).toBe(0);
      expect(await fixtures.state(id)).toEqual({
        available: 1,
        reservations: 0,
        quantity: 0,
      });
    } finally {
      await fixtures.owner.query(
        `DROP TRIGGER IF EXISTS ${name} ON app.reservations`,
      );
      await fixtures.owner.query(`DROP FUNCTION IF EXISTS app.${name}()`);
    }
    expectSuccess(await harness.reserve(id, { key, instance: 1 }), id);
    expect(await fixtures.state(id)).toEqual({
      available: 0,
      reservations: 1,
      quantity: 1,
    });
    expect(await fixtures.receiptCount()).toBe(1);
  });
}
