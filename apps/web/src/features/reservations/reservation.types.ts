import type { z } from 'zod';
import type {
  quantityFormSchema,
  reservationIntentSchema,
  reservationReceiptSchema,
} from './reservation.schemas';

export type QuantityFormInput = z.input<typeof quantityFormSchema>;
export type QuantityFormValues = z.output<typeof quantityFormSchema>;
export type ReservationIntent = z.infer<typeof reservationIntentSchema>;
export type ReservationReceipt = z.infer<typeof reservationReceiptSchema>;

export type ReservationState =
  | { status: 'idle' }
  | {
      status: 'completed';
      key: string;
      receipt: ReservationReceipt;
      replayed: boolean;
    }
  | {
      status: 'uncertain' | 'unauthenticated' | 'blocked';
      key: string | null;
      message: string;
    };

export type IntentSnapshot =
  | { status: 'loading' | 'unavailable' | 'corrupt' }
  | { status: 'ready'; intent: ReservationIntent | null };

export interface ReservationPanelProps {
  actorId: string;
  workshopId: string;
}
