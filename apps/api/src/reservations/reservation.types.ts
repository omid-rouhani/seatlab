import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { z } from 'zod';
import type {
  createReservationSchema,
  reservationReceiptSchema,
} from './reservation.schemas.js';

export type CreateReservation = z.infer<typeof createReservationSchema>;
export type ReservationReceipt = z.infer<typeof reservationReceiptSchema>;
export type ReservationBody = ReservationReceipt['body'];
export type ReservationOutcome = ReservationReceipt & { replayed: boolean };

// Derive the actual driver transaction type instead of duplicating its generics.
export type ReservationTransaction = Parameters<
  Parameters<NodePgDatabase['transaction']>[0]
>[0];

export interface ReservationCommand {
  actorId: string;
  workshopId: string;
  quantity: number;
  key: string;
}

export type RequestClaim = { id: string } | { outcome: ReservationOutcome };
