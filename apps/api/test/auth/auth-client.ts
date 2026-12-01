import type { TestCredentials } from './auth-test-config.js';

export interface AuthReply {
  status: number;
  headers: Headers;
  body: unknown;
}

interface RequestOptions {
  cookie?: string;
  body?: unknown;
  origin?: string | null;
  site?: string;
  headers?: Record<string, string>;
}

export class AuthClient {
  constructor(
    readonly baseUrl: string,
    readonly origin: string,
  ) {}

  async request(
    method: 'GET' | 'POST',
    path: string,
    options: RequestOptions = {},
  ): Promise<AuthReply> {
    const headers = new Headers(options.headers);
    if (options.cookie) headers.set('Cookie', options.cookie);
    if (options.site) headers.set('Sec-Fetch-Site', options.site);
    if (method === 'POST') {
      const origin =
        options.origin === undefined ? this.origin : options.origin;
      if (origin !== null) headers.set('Origin', origin);
    }
    const init: RequestInit = {
      method,
      headers,
      signal: AbortSignal.timeout(10_000),
    };
    if (method === 'POST' && options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
      init.body = JSON.stringify(options.body);
    }
    const response = await fetch(`${this.baseUrl}/api${path}`, init);
    const text = await response.text();
    // Native CSRF rejection can be plain text; a 204 has no body to parse.
    const body: unknown =
      text && response.headers.get('Content-Type')?.includes('json')
        ? JSON.parse(text)
        : text || undefined;
    return { status: response.status, headers: response.headers, body };
  }

  signIn(credentials: TestCredentials): Promise<AuthReply> {
    const { email, password } = credentials;
    return this.request('POST', '/auth/sign-in', { body: { email, password } });
  }
}

export function sessionCookie(reply: AuthReply): string {
  if (reply.status !== 200)
    throw new Error(`Test sign-in failed: ${reply.status}`);
  const header = reply.headers
    .getSetCookie()
    .find(
      (value) =>
        value.startsWith('seatlab.sid=') ||
        value.startsWith('__Host-seatlab.sid='),
    );
  if (!header) throw new Error('Sign-in did not set the session cookie');
  return header.split(';', 1)[0];
}
