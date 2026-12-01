import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getServerEnvironment } from '@/lib/api';

function cookieConfiguration() {
  // Local next build/start still uses HTTP; cookie policy follows the public origin.
  const secure = new URL(getServerEnvironment().WEB_ORIGIN).protocol === 'https:';
  return {
    name: secure ? '__Host-seatlab.sid' : 'seatlab.sid',
    options: { httpOnly: true, secure, sameSite: 'lax', path: '/' } as const,
  };
}
// The native Nest session token is exactly 32 random bytes encoded as base64url.
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;

export async function sessionHeaders(): Promise<Headers> {
  const headers = new Headers();
  const store = await cookies();
  const { name } = cookieConfiguration();
  const token = store.get(name)?.value;
  if (token && tokenFormat.test(token)) {
    // Never forward the browser's entire Cookie header to another service.
    headers.set('Cookie', `${name}=${token}`);
  }
  return headers;
}

export async function acceptSessionCookie(response: Response): Promise<void> {
  const { name, options } = cookieConfiguration();
  const raw = response.headers.getSetCookie().find((header) => header.startsWith(`${name}=`));
  if (!raw) throw new Error('Authentication response omitted the session cookie');
  // Use Next's public response-cookie parser; Expires can itself contain commas.
  const parsed = new NextResponse(null, {
    headers: { 'Set-Cookie': raw },
  }).cookies.get(name);
  if (
    !parsed ||
    !tokenFormat.test(parsed.value) ||
    !parsed.maxAge ||
    parsed.maxAge <= 0 ||
    parsed.maxAge > 28_800
  ) {
    throw new Error('Authentication response contained an invalid session cookie');
  }
  (await cookies()).set(name, parsed.value, {
    ...options,
    maxAge: parsed.maxAge,
    ...(parsed.expires ? { expires: parsed.expires } : {}),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const { name, options } = cookieConfiguration();
  // __Host- cookies still require Secure when they are being expired.
  (await cookies()).set(name, '', { ...options, maxAge: 0 });
}
