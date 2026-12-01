'use server';

import { redirect } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { clearSessionCookie, sessionHeaders } from './session-cookie';
import type { SignOutState } from './auth.types';

export async function signOutAction(): Promise<SignOutState> {
  try {
    const response = await fetchApi('/api/auth/sign-out', {
      method: 'POST',
      headers: await sessionHeaders(),
    });
    if (response.status !== 204) {
      return { message: 'Sign-out could not be confirmed. Please try again.' };
    }
    // Clear only after Nest confirms revocation, so a failed logout is visible.
    await clearSessionCookie();
  } catch {
    return { message: 'The connection was interrupted. Sign-out is not yet confirmed.' };
  }
  redirect('/login');
}
