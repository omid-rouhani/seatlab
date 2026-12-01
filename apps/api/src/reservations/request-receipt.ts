import { createHash } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { idempotencyRequests } from '../database/schema.js';
import { reservationReceiptSchema } from './reservation.schemas.js';
import type {
  RequestClaim,
  ReservationCommand,
  ReservationTransaction,
} from './reservation.types.js';

const operation = 'reserve:v1';

export async function claimRequest(
  tx: ReservationTransaction,
  command: ReservationCommand,
): Promise<RequestClaim> {
  const { actorId, workshopId, quantity, key } = command;
  const requestHash = createHash('sha256')
    .update(JSON.stringify([operation, workshopId.toLowerCase(), quantity]))
    .digest('hex');

  const [claimed] = await tx
    .insert(idempotencyRequests)
    .values({ actorId, operation, key, requestHash })
    .onConflictDoNothing({
      target: [
        idempotencyRequests.actorId,
        idempotencyRequests.operation,
        idempotencyRequests.key,
      ],
    })
    .returning({ id: idempotencyRequests.id });

  if (claimed) return claimed;

  // A separate statement gets a fresh Read Committed snapshot after waiting.
  const [existing] = await tx
    .select({
      requestHash: idempotencyRequests.requestHash,
      statusCode: idempotencyRequests.statusCode,
      responseBody: idempotencyRequests.responseBody,
    })
    .from(idempotencyRequests)
    .where(
      and(
        eq(idempotencyRequests.actorId, actorId),
        eq(idempotencyRequests.operation, operation),
        eq(idempotencyRequests.key, key),
      ),
    );

  if (!existing) throw new Error('Committed idempotency receipt is missing');

  if (existing.requestHash !== requestHash) {
    return {
      outcome: {
        statusCode: 409,
        body: {
          statusCode: 409,
          code: 'IDEMPOTENCY_KEY_REUSED',
          message: 'Use a new key for a different reservation request',
        },
        replayed: false,
      },
    };
  }

  const receipt = reservationReceiptSchema.parse({
    statusCode: existing.statusCode,
    body: existing.responseBody,
  });
  return { outcome: { ...receipt, replayed: true } };
}
