import { createHash } from 'node:crypto';
import { minutes } from '@nestjs/throttler';
import type { ThrottlerModuleOptions } from '@nestjs/throttler';
import { z } from 'zod';
import { emailSchema } from './auth.schemas.js';

const identitySchema = z.object({ email: emailSchema });

export const signInThrottle = {
  throttlers: [
    // The local BFF shares one IP; public deployments need a trusted client-IP policy.
    { name: 'ip', ttl: minutes(1), limit: 10 },
    {
      name: 'account',
      ttl: minutes(1),
      limit: 5,
      getTracker(request: Record<string, unknown>) {
        const parsed = identitySchema.safeParse(request.body);
        const identity = parsed.success ? parsed.data.email : 'invalid';
        return createHash('sha256').update(identity).digest('hex');
      },
    },
  ],
} satisfies ThrottlerModuleOptions;
