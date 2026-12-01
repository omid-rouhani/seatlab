import 'server-only';
import { z } from 'zod';

const serverEnvironmentSchema = z.object({
  API_BASE_URL: z.url(),
  WEB_ORIGIN: z.url(),
});

export function getServerEnvironment() {
  const environment = serverEnvironmentSchema.parse({
    API_BASE_URL: process.env.API_BASE_URL,
    WEB_ORIGIN: process.env.WEB_ORIGIN,
  });
  const origin = new URL(environment.WEB_ORIGIN);
  const api = new URL(environment.API_BASE_URL);
  if (
    ![origin.protocol, api.protocol].every((protocol) => ['http:', 'https:'].includes(protocol))
  ) {
    throw new Error('API_BASE_URL and WEB_ORIGIN must use HTTP or HTTPS');
  }
  if (origin.origin !== environment.WEB_ORIGIN) {
    throw new Error('WEB_ORIGIN must be an origin without a path or trailing slash');
  }
  return environment;
}

export async function fetchApi(path: string, init: RequestInit = {}) {
  const environment = getServerEnvironment();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.method && init.method !== 'GET') {
    // Next has already checked the browser Origin; Nest trusts this BFF origin.
    headers.set('Origin', environment.WEB_ORIGIN);
  }
  return fetch(new URL(path, environment.API_BASE_URL), {
    ...init,
    headers,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
  });
}
