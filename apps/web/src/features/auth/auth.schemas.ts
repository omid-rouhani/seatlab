import { z } from 'zod';

export const signInSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, 'Email must be 254 characters or fewer.')
    .pipe(z.email('Enter a valid email address.')),
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(128, 'Password must be 128 characters or fewer.'),
});

export const sessionUserSchema = z.strictObject({
  id: z.uuidv7(),
  email: z.email(),
  displayName: z.string().min(1).max(100),
});

export const sessionResponseSchema = z.strictObject({
  user: sessionUserSchema,
});
