import { z } from 'zod';

// HTML inputs provide strings; the successful form result contains a number.
export const quantityFormSchema = z.strictObject({
  quantity: z.coerce
    .number<string>({ error: 'Enter a valid number of seats.' })
    .int('Use a whole number of seats.')
    .min(1, 'Choose at least one seat.')
    .max(10, 'You can reserve up to 10 seats at a time.'),
});

export const reservationIntentSchema = z.strictObject({
  key: z.uuid(),
  actorId: z.uuidv7(),
  workshopId: z.uuidv7(),
  quantity: z.number().int().min(1).max(10),
});

export const reservationReceiptSchema = z.discriminatedUnion('statusCode', [
  z.strictObject({
    statusCode: z.literal(201),
    body: z.strictObject({
      id: z.uuidv7(),
      workshopId: z.uuidv7(),
      quantity: z.number().int().min(1).max(10),
      status: z.literal('reserved'),
      createdAt: z.iso.datetime(),
    }),
  }),
  z.strictObject({
    statusCode: z.literal(404),
    body: z.strictObject({
      statusCode: z.literal(404),
      code: z.literal('WORKSHOP_NOT_FOUND'),
      message: z.string(),
    }),
  }),
  z.strictObject({
    statusCode: z.literal(409),
    body: z.strictObject({
      statusCode: z.literal(409),
      code: z.enum(['INSUFFICIENT_CAPACITY', 'IDEMPOTENCY_KEY_REUSED']),
      message: z.string(),
    }),
  }),
]);
