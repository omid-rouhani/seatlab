import type { SessionRecord } from '@nestjs/authentication';
import { authSessions } from '../database/auth.schema.js';

export const sessionColumns = {
  id: authSessions.tokenHash,
  userId: authSessions.userId,
  createdAt: authSessions.createdAt,
  expiresAt: authSessions.expiresAt,
  lastActiveAt: authSessions.lastActiveAt,
  mfa: authSessions.mfa,
  metadata: authSessions.metadata,
};

type StoredSession = Omit<typeof authSessions.$inferSelect, 'tokenHash'>;

export function toSessionRecord(row: StoredSession): SessionRecord {
  const { mfa, metadata, ...record } = row;
  // SQL NULL is not the native store contract's absent optional property.
  return {
    ...record,
    ...(mfa === null ? {} : { mfa }),
    ...(metadata === null ? {} : { metadata }),
  };
}
