import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { ReservationState } from './reservation.types';

export function ReservationResult({ state }: { state: ReservationState }) {
  if (state.status === 'idle') return null;
  if (state.status !== 'completed') {
    return (
      <Alert variant={state.status === 'blocked' ? 'destructive' : 'default'}>
        <AlertTitle>
          {state.status === 'uncertain'
            ? 'Your reservation needs a status check'
            : 'Reservation not confirmed'}
        </AlertTitle>
        <AlertDescription>
          {state.message}{' '}
          {state.status === 'unauthenticated' && (
            <Link href="/login" className="underline underline-offset-4">
              Sign in again
            </Link>
          )}
        </AlertDescription>
      </Alert>
    );
  }
  const { receipt } = state;
  return (
    <Alert role="status">
      <AlertTitle>
        {receipt.statusCode === 201 ? 'Your seats are reserved' : 'No reservation was made'}
      </AlertTitle>
      <AlertDescription>
        {receipt.statusCode === 201 ? (
          <div className="grid gap-2">
            <p>
              {receipt.body.quantity} {receipt.body.quantity === 1 ? 'seat is' : 'seats are'}{' '}
              confirmed for you.
            </p>
            <code dir="ltr" className="break-all text-xs">
              {receipt.body.id}
            </code>
          </div>
        ) : (
          <p>
            {receipt.statusCode === 404
              ? 'This workshop is no longer available.'
              : 'There are not enough seats for this reservation.'}
          </p>
        )}
        {state.replayed && (
          <p>Your previous result was recovered. No additional seats were reserved.</p>
        )}
      </AlertDescription>
    </Alert>
  );
}
