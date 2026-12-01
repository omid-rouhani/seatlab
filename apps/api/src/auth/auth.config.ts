import type { AuthenticationModuleOptions } from '@nestjs/authentication';
import type { ConfigService } from '@nestjs/config';
import type { Environment } from '../database/environment.schema.js';

export function authenticationOptions(
  config: ConfigService<Environment, true>,
): AuthenticationModuleOptions {
  const origin = config.get('WEB_ORIGIN', { infer: true });
  const secure = new URL(origin).protocol === 'https:';
  return {
    session: {
      cookieName: secure ? '__Host-seatlab.sid' : 'seatlab.sid',
      cookie: { secure, sameSite: 'lax', path: '/' },
      absoluteTtl: '8h',
      idleTtl: '30m',
      touchInterval: '1m',
      trustedOrigins: [origin],
    },
  };
}
