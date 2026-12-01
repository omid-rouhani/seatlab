import { z } from 'zod';

export const databaseUrlSchema = z.url({ protocol: /^postgres(ql)?$/ });

export const webOriginSchema = z
  .url({ protocol: /^https?$/ })
  .refine((value) => URL.canParse(value) && new URL(value).origin === value, {
    message:
      'Use an exact origin without a trailing slash, path, or credentials',
  });

export const environmentSchema = z
  .object({
    DATABASE_URL: databaseUrlSchema,
    NODE_ENV: z.enum(['development', 'test', 'production']),
    WEB_ORIGIN: webOriginSchema,
  })
  .refine(
    (env) =>
      env.NODE_ENV !== 'production' || env.WEB_ORIGIN.startsWith('https://'),
    {
      message: 'The production web origin must use HTTPS',
      path: ['WEB_ORIGIN'],
    },
  );

export type Environment = z.infer<typeof environmentSchema>;
