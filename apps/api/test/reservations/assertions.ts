import { expect } from 'vitest';
import { z } from 'zod';
import type { ReservationReply } from './harness.js';

const successSchema = z.strictObject({
  id: z.uuidv7(),
  workshopId: z.uuidv7(),
  quantity: z.number().int().min(1).max(10),
  status: z.literal('reserved'),
  createdAt: z.iso.datetime(),
});

export function expectSuccess(
  reply: ReservationReply,
  workshopId: string,
  quantity = 1,
) {
  expect(reply.status).toBe(201);
  const body = successSchema.parse(reply.body);
  expect(body).toMatchObject({ workshopId, quantity });
  expect(reply.headers.get('Cache-Control')).toBe('no-store');
  return body;
}

export function expectDomainFailure(
  reply: ReservationReply,
  statusCode: 404 | 409,
  code: string,
  replayed: boolean,
): void {
  expect(reply.status).toBe(statusCode);
  expect(reply.body).toEqual({ statusCode, code, message: expect.any(String) });
  expect(reply.headers.get('Idempotency-Replayed')).toBe(String(replayed));
  expect(reply.headers.get('Cache-Control')).toBe('no-store');
}
