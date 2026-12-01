import { z } from 'zod';

export const reservationWorkshopIdSchema = z.uuidv7().toLowerCase();
export const idempotencyKeySchema = z.uuid().toLowerCase();
export const createReservationSchema = z.strictObject({
  quantity: z.number().int().min(1).max(10),
});

const reservationBodySchema = z.strictObject({
  id: z.uuidv7(),
  workshopId: z.uuidv7(),
  quantity: z.number().int().min(1).max(10),
  status: z.literal('reserved'),
  createdAt: z.iso.datetime(),
});

const notFoundBodySchema = z.strictObject({
  statusCode: z.literal(404),
  code: z.literal('WORKSHOP_NOT_FOUND'),
  message: z.string(),
});

const conflictBodySchema = z.strictObject({
  statusCode: z.literal(409),
  code: z.enum(['INSUFFICIENT_CAPACITY', 'IDEMPOTENCY_KEY_REUSED']),
  message: z.string(),
});

// Revalidate persisted JSON: Drizzle's $type<T>() is a compile-time contract.
export const reservationReceiptSchema = z.discriminatedUnion('statusCode', [
  z.strictObject({ statusCode: z.literal(201), body: reservationBodySchema }),
  z.strictObject({ statusCode: z.literal(404), body: notFoundBodySchema }),
  z.strictObject({ statusCode: z.literal(409), body: conflictBodySchema }),
]);
