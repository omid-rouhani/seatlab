import { Injectable } from '@nestjs/common';
import { AuthenticationStorage } from '@nestjs/authentication';
import type {
  SessionRecord,
  SessionStore as SessionStoreContract,
} from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, lt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { authSessions, users } from '../database/auth.schema.js';
import { sessionColumns, toSessionRecord } from './session-record.js';

@Injectable()
export class SessionStore implements SessionStoreContract {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const [row] = await this.db
      .select({
        session: sessionColumns,
        user: {
          id: users.id,
          email: users.email,
          displayName: users.displayName,
        },
        enabled: users.enabled,
      })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(eq(authSessions.tokenHash, id));
    return row
      ? {
          ...toSessionRecord(row.session),
          extra: { user: row.enabled ? row.user : null },
        }
      : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.db.insert(authSessions).values({
      tokenHash: record.id,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      lastActiveAt: record.lastActiveAt,
      mfa: record.mfa,
      metadata: record.metadata,
    });
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    // UPDATE cannot resurrect a row deleted by a concurrent sign-out.
    await this.db
      .update(authSessions)
      .set({ lastActiveAt })
      .where(
        and(
          eq(authSessions.tokenHash, id),
          lt(authSessions.lastActiveAt, lastActiveAt),
        ),
      );
  }

  async deleteSession(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(authSessions)
      .where(eq(authSessions.tokenHash, id))
      .returning({ id: authSessions.id });
    return deleted.length > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.db
      .select(sessionColumns)
      .from(authSessions)
      .where(eq(authSessions.userId, userId));
    return rows.map(toSessionRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.db.delete(authSessions).where(eq(authSessions.userId, userId));
  }
}
