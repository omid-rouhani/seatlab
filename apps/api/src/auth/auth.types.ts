import type { users } from '../database/auth.schema.js';

export type AuthUser = Pick<
  typeof users.$inferSelect,
  'id' | 'email' | 'displayName'
>;

export type AuthResponse = Readonly<{ user: AuthUser }>;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    sessionExtra: { user: AuthUser | null };
  }
}
