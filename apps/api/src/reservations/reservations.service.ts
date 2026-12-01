import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { idempotencyRequests } from '../database/schema.js';
import { createReservation } from './create-reservation.js';
import { claimRequest } from './request-receipt.js';
import type {
  ReservationCommand,
  ReservationOutcome,
} from './reservation.types.js';

@Injectable()
export class ReservationsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async reserve(command: ReservationCommand): Promise<ReservationOutcome> {
    return await this.db.transaction(
      async (tx) => {
        // Bound lock waiting; SET LOCAL stops applying at transaction end.
        await tx.execute(sql`set local lock_timeout = '750ms'`);
        const claim = await claimRequest(tx, command);
        if ('outcome' in claim) return claim.outcome;

        const receipt = await createReservation(tx, command, claim.id);
        const [completed] = await tx
          .update(idempotencyRequests)
          .set({ statusCode: receipt.statusCode, responseBody: receipt.body })
          .where(eq(idempotencyRequests.id, claim.id))
          .returning({ id: idempotencyRequests.id });

        if (!completed) throw new Error('Request receipt was not completed');

        // Returning a 404/409 outcome commits its receipt; throwing rolls back.
        return { ...receipt, replayed: false };
      },
      { isolationLevel: 'read committed', accessMode: 'read write' },
    );
  }
}
