'use client';

import { useSyncExternalStore } from 'react';
import { reservationIntentSchema } from './reservation.schemas';
import type { IntentSnapshot, ReservationIntent } from './reservation.types';

const changeEvent = 'seatlab:reservation-intent';
const unavailable = '!storage-unavailable';
const storageKey = (actorId: string, workshopId: string) =>
  `seatlab:intent:v1:${actorId}:${workshopId}`;

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener('storage', listener);
  };
}

function readRaw(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? '';
  } catch {
    return unavailable;
  }
}

export function useReservationIntent(actorId: string, workshopId: string): IntentSnapshot {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(storageKey(actorId, workshopId)),
    () => null,
  );
  if (raw === null) return { status: 'loading' };
  if (raw === unavailable) return { status: 'unavailable' };
  if (!raw) return { status: 'ready', intent: null };
  try {
    const intent = reservationIntentSchema.parse(JSON.parse(raw));
    if (intent.actorId !== actorId || intent.workshopId !== workshopId)
      return { status: 'corrupt' };
    return { status: 'ready', intent };
  } catch {
    return { status: 'corrupt' };
  }
}

export function saveNewIntent(intent: ReservationIntent): void {
  const key = storageKey(intent.actorId, intent.workshopId);
  // Do not overwrite an unresolved operation, including one restored after reload.
  if (sessionStorage.getItem(key) !== null) throw new Error('An intent already exists');
  sessionStorage.setItem(key, JSON.stringify(intent));
  window.dispatchEvent(new Event(changeEvent));
}

export function clearCompletedIntent(intent: ReservationIntent): void {
  sessionStorage.removeItem(storageKey(intent.actorId, intent.workshopId));
  window.dispatchEvent(new Event(changeEvent));
}
