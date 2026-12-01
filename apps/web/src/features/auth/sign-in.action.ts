'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { fetchApi } from '@/lib/api';
import { sessionResponseSchema, signInSchema } from './auth.schemas';
import { acceptSessionCookie } from './session-cookie';
import type { SignInState } from './auth.types';

export async function signInAction(
  _previousState: SignInState,
  input: unknown,
): Promise<SignInState> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Check the highlighted fields.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  try {
    const response = await fetchApi('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });
    if (response.status === 401) {
      return { status: 'error', message: 'Email or password is incorrect.' };
    }
    if (response.status === 429) {
      return {
        status: 'error',
        message: 'Too many sign-in attempts. Wait a minute and try again.',
      };
    }
    if (!response.ok) {
      return {
        status: 'error',
        message: 'Sign-in could not be confirmed. Please try again.',
      };
    }
    sessionResponseSchema.parse(await response.json());
    await acceptSessionCookie(response);
  } catch {
    return {
      status: 'error',
      message: 'The sign-in service is unavailable. Please try again shortly.',
    };
  }
  // redirect throws a framework control signal; keep it outside try/catch.
  redirect('/workshops');
}
