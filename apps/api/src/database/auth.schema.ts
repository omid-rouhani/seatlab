import type { MfaState } from '@nestjs/authentication';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  jsonb,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { appSchema } from './app-schema.js';

export const users = appSchema.table(
  'users',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    email: varchar('email', { length: 254 }).notNull().unique(),
    displayName: varchar('display_name', { length: 80 }).notNull(),
    passwordHash: text('password_hash'),
    enabled: boolean('enabled').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'users_email_normalized',
      sql`${table.email} = lower(btrim(${table.email}))`,
    ),
    check(
      'users_display_name_valid',
      sql`char_length(btrim(${table.displayName})) > 0`,
    ),
    check(
      'users_enabled_has_password',
      sql`not ${table.enabled} or ${table.passwordHash} is not null`,
    ),
  ],
);

export const authSessions = appSchema.table(
  'auth_sessions',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    // This is the native SessionRecord.id; the raw browser token is never stored.
    tokenHash: varchar('token_hash', { length: 43 }).notNull().unique(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull(),
    mfa: varchar('mfa', { length: 16 }).$type<MfaState>(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  },
  (table) => [
    index('auth_sessions_user_id_idx').on(table.userId),
    index('auth_sessions_expires_at_idx').on(table.expiresAt),
    check(
      'auth_sessions_expiry_valid',
      sql`${table.expiresAt} > ${table.createdAt}`,
    ),
    check(
      'auth_sessions_mfa_valid',
      sql`${table.mfa} in ('pending', 'verified')`,
    ),
    check(
      'auth_sessions_hash_length',
      sql`char_length(${table.tokenHash}) = 43`,
    ),
  ],
);
