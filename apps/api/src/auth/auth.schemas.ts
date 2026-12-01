import { z } from 'zod';

// Account identifiers are case-insensitive by this application's contract.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

export const signInSchema = z.strictObject({
  email: emailSchema,
  // Login verifies existing passwords; creation has its own stronger minimum.
  password: z.string().min(1).max(128),
});

export type SignInInput = z.infer<typeof signInSchema>;
