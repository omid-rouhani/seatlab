import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from './database/environment.schema.js';

export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Environment, true>>(ConfigService);
  app.setGlobalPrefix('api');
  app.useSecurityHeaders({
    strictTransportSecurity:
      config.get('NODE_ENV', { infer: true }) === 'production',
  });
  // The BFF uses this exact Origin; browser cross-origin writes are rejected.
  app.enableCsrfProtection({
    trustedOrigins: [config.get('WEB_ORIGIN', { infer: true })],
  });
}
