import { and, eq, gte, sql } from 'drizzle-orm';
import { reservations, workshops } from '../database/schema.js';
import type {
  ReservationCommand,
  ReservationReceipt,
  ReservationTransaction,
} from './reservation.types.js';

export async function createReservation(
  tx: ReservationTransaction,
  command: ReservationCommand,
  requestId: string,
): Promise<ReservationReceipt> {
  const { actorId, workshopId, quantity } = command;
  const [stock] = await tx
    .update(workshops)
    .set({ available: sql`${workshops.available} - ${quantity}` })
    .where(
      and(eq(workshops.id, workshopId), gte(workshops.available, quantity)),
    )
    .returning({ id: workshops.id });

  if (!stock) {
    const [workshop] = await tx
      .select({ id: workshops.id })
      .from(workshops)
      .where(eq(workshops.id, workshopId));

    if (!workshop) {
      return {
        statusCode: 404,
        body: {
          statusCode: 404,
          code: 'WORKSHOP_NOT_FOUND',
          message: 'Workshop not found',
        },
      };
    }

    return {
      statusCode: 409,
      body: {
        statusCode: 409,
        code: 'INSUFFICIENT_CAPACITY',
        message: 'Not enough seats are available',
      },
    };
  }

  const [reservation] = await tx
    .insert(reservations)
    .values({ actorId, workshopId, quantity, requestId })
    .returning({
      id: reservations.id,
      workshopId: reservations.workshopId,
      quantity: reservations.quantity,
      createdAt: reservations.createdAt,
    });

  if (!reservation) throw new Error('Reservation insert returned no row');

  return {
    statusCode: 201,
    body: {
      ...reservation,
      status: 'reserved',
      createdAt: reservation.createdAt.toISOString(),
    },
  };
}
