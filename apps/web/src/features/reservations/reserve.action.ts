'use server';

import { refresh } from 'next/cache';
import { fetchApi } from '@/lib/api';
import { getCurrentUser } from '@/features/auth/get-current-user';
import { sessionHeaders } from '@/features/auth/session-cookie';
import { reservationIntentSchema, reservationReceiptSchema } from './reservation.schemas';
import type { ReservationState } from './reservation.types';

export async function reserveAction(
  _previousState: ReservationState,
  input: unknown,
): Promise<ReservationState> {
  const parsed = reservationIntentSchema.safeParse(input);
  if (!parsed.success)
    return {
      status: 'blocked',
      key: null,
      message: 'This request is invalid. No new reservation was sent.',
    };
  const intent = parsed.data;
  try {
    const user = await getCurrentUser();
    if (!user)
      return {
        status: 'unauthenticated',
        key: intent.key,
        message: 'Sign in with the same account. Your reservation request has been kept.',
      };
    // actorId from the browser is a consistency check, never an authorization claim.
    if (user.id !== intent.actorId) {
      return {
        status: 'blocked',
        key: intent.key,
        message:
          'This request belongs to another account. Sign in with the original account to recover it.',
      };
    }
    const headers = await sessionHeaders();
    headers.set('Content-Type', 'application/json');
    headers.set('Idempotency-Key', intent.key);
    const response = await fetchApi(`/api/workshops/${intent.workshopId}/reservations`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ quantity: intent.quantity }),
    });
    if (response.status === 401)
      return {
        status: 'unauthenticated',
        key: intent.key,
        message: 'Your session expired. Sign in with the same account to recover this reservation.',
      };
    if (![201, 404, 409].includes(response.status))
      throw new Error('No definitive receipt received');
    const receipt = reservationReceiptSchema.parse({
      statusCode: response.status,
      body: await response.json(),
    });
    if (
      receipt.statusCode === 201 &&
      (receipt.body.workshopId !== intent.workshopId || receipt.body.quantity !== intent.quantity)
    ) {
      throw new Error('Receipt does not match the submitted intent');
    }
    if (receipt.statusCode === 409 && receipt.body.code === 'IDEMPOTENCY_KEY_REUSED') {
      return {
        status: 'blocked',
        key: intent.key,
        message:
          'This request reference was used with different details. Keep the reference and contact the organizer.',
      };
    }
    // Reads are no-store; refresh requests fresh availability in the same roundtrip.
    refresh();
    return {
      status: 'completed',
      key: intent.key,
      receipt,
      replayed: response.headers.get('Idempotency-Replayed') === 'true',
    };
  } catch {
    // A timed-out POST can already be committed. Retrying must keep this key/body.
    return {
      status: 'uncertain',
      key: intent.key,
      message:
        'We could not confirm the result. Check this reservation again without starting a new one.',
    };
  }
}
