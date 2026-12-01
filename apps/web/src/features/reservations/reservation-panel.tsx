'use client';

import { startTransition, useActionState, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { clearCompletedIntent, saveNewIntent, useReservationIntent } from './intent-storage';
import { QuantityForm } from './quantity-form';
import { ReservationResult } from './reservation-result';
import { reserveAction } from './reserve.action';
import type {
  QuantityFormValues,
  ReservationIntent,
  ReservationPanelProps,
  ReservationState,
} from './reservation.types';

export function ReservationPanel({ actorId, workshopId }: ReservationPanelProps) {
  const stored = useReservationIntent(actorId, workshopId);
  const submitting = useRef(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [state, dispatch, pending] = useActionState<ReservationState, ReservationIntent>(
    async (previous, intent) => {
      try {
        return await reserveAction(previous, intent);
      } catch {
        return {
          status: 'uncertain',
          key: intent.key,
          message: 'Your connection was interrupted. Check the result of this same reservation.',
        };
      } finally {
        submitting.current = false;
      }
    },
    { status: 'idle' },
  );

  function send(intent: ReservationIntent) {
    if (submitting.current) return;
    submitting.current = true;
    startTransition(() => dispatch(intent));
  }

  function startReservation(values: QuantityFormValues) {
    if (submitting.current) return;
    try {
      const intent = {
        key: crypto.randomUUID(),
        actorId,
        workshopId,
        quantity: values.quantity,
      };
      // Persist before calling the action; reloading cannot silently create a new key.
      saveNewIntent(intent);
      setStorageError(null);
      send(intent);
    } catch {
      setStorageError('This tab could not save your request. No new reservation was sent.');
    }
  }

  if (stored.status === 'loading')
    return (
      <p role="status">
        <Spinner className="inline" /> Restoring your reservation request...
      </p>
    );
  if (stored.status !== 'ready')
    return (
      <Alert variant="destructive">
        <AlertDescription>
          We cannot read your previous request. Booking is paused to avoid a duplicate. Keep this
          tab open and contact the organizer before clearing browser data.
        </AlertDescription>
      </Alert>
    );

  const intent = stored.intent;
  const current: ReservationState =
    intent && state.status !== 'idle' && state.key === intent.key ? state : { status: 'idle' };
  function newReservation() {
    if (!intent || current.status !== 'completed' || pending) return;
    try {
      clearCompletedIntent(intent);
      setStorageError(null);
    } catch {
      setStorageError('The completed request could not be cleared. Please try again.');
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {storageError && (
        <Alert variant="destructive">
          <AlertDescription>{storageError}</AlertDescription>
        </Alert>
      )}
      {!intent ? (
        <QuantityForm onValid={startReservation} disabled={pending} />
      ) : (
        <>
          <p>
            Selected seats: <strong>{intent.quantity}</strong>
          </p>
          <ReservationResult state={current} />
          <details className="text-sm text-muted-foreground">
            <summary className="cursor-pointer">Request reference</summary>
            <code dir="ltr" className="mt-2 block break-all text-xs">
              {intent.key}
            </code>
          </details>
          {current.status === 'completed' ? (
            <Button type="button" variant="outline" onClick={newReservation} disabled={pending}>
              Start a new reservation
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => send(intent)}
              disabled={
                pending || current.status === 'blocked' || current.status === 'unauthenticated'
              }
            >
              {pending && <Spinner data-icon="inline-start" />}{' '}
              {pending ? 'Checking...' : 'Check reservation result'}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
