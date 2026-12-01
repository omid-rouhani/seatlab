import type { z } from 'zod';
import type { sessionUserSchema, signInSchema } from './auth.schemas';

export type SessionUser = z.infer<typeof sessionUserSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SignInState =
  | { status: 'idle' }
  | {
      status: 'error';
      message: string;
      fieldErrors?: Partial<Record<keyof SignInInput, string[]>>;
    };
export type SignOutState = { message: string | null };
