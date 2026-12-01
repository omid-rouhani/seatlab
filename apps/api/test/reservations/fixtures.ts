import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

export class ReservationFixtures {
  private readonly workshopIds = new Set<string>();
  private readonly requestKeys = new Set<string>();

  constructor(readonly owner: Pool) {}

  key(): string {
    const key = randomUUID();
    this.requestKeys.add(key);
    return key;
  }

  async workshop(capacity = 1, available = capacity): Promise<string> {
    const result = await this.owner.query<{ id: string }>(
      `INSERT INTO app.workshops (slug, title, capacity, available)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [
        `reservation-test-${randomUUID()}`,
        'Isolated reservation test',
        capacity,
        available,
      ],
    );
    const id = result.rows[0].id;
    this.workshopIds.add(id);
    return id;
  }

  async missingWorkshopId(): Promise<string> {
    const result = await this.owner.query<{ id: string }>(
      'SELECT uuidv7() AS id',
    );
    return result.rows[0].id;
  }

  async state(id: string) {
    const result = await this.owner.query<{
      available: number;
      reservations: number;
      quantity: number;
    }>(
      `SELECT w.available,
              (SELECT count(*)::int FROM app.reservations r
               WHERE r.workshop_id = w.id) AS reservations,
              (SELECT coalesce(sum(r.quantity), 0)::int FROM app.reservations r
               WHERE r.workshop_id = w.id) AS quantity
       FROM app.workshops w WHERE w.id = $1`,
      [id],
    );
    return result.rows[0];
  }

  async receiptCount(keys: string[] = [...this.requestKeys]): Promise<number> {
    const result = await this.owner.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM app.idempotency_requests
       WHERE operation = 'reserve:v1' AND key = ANY($1::uuid[])`,
      [keys],
    );
    return result.rows[0].count;
  }

  async restock(id: string, available: number): Promise<void> {
    await this.owner.query(
      'UPDATE app.workshops SET available = $2 WHERE id = $1',
      [id, available],
    );
  }

  async cleanup(): Promise<void> {
    const client = await this.owner.connect();
    try {
      await client.query('BEGIN');
      // Child rows go first. Each ID/key belongs to this test, never a seed row.
      await client.query(
        'DELETE FROM app.reservations WHERE workshop_id = ANY($1::uuid[])',
        [[...this.workshopIds]],
      );
      await client.query(
        `DELETE FROM app.idempotency_requests
         WHERE operation = 'reserve:v1' AND key = ANY($1::uuid[])`,
        [[...this.requestKeys]],
      );
      await client.query(
        'DELETE FROM app.workshops WHERE id = ANY($1::uuid[])',
        [[...this.workshopIds]],
      );
      await client.query('COMMIT');
      this.workshopIds.clear();
      this.requestKeys.clear();
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
