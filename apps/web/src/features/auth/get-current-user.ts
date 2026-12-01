import 'server-only';
import { cache } from 'react';
import { fetchApi } from '@/lib/api';
import { sessionResponseSchema } from './auth.schemas';
import { sessionHeaders } from './session-cookie';
import type { SessionUser } from './auth.types';

// React cache deduplicates this read within one server render, not across users.
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const headers = await sessionHeaders();
  if (!headers.has('Cookie')) return null;
  const response = await fetchApi('/api/auth/me', { headers });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Session service is unavailable');
  const payload: unknown = await response.json();
  return sessionResponseSchema.parse(payload).user;
});
