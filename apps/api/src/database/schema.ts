import { sql } from 'drizzle-orm';
import {
  char,
  check,
  index,
  integer,
  jsonb,
  smallint,
  text,
  timestamp,
  uuid,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';
import type { ReservationBody } from '../reservations/reservation.types.js';
import { appSchema } from './app-schema.js';
import { users } from './auth.schema.js';

export { appSchema } from './app-schema.js';
export { users, authSessions } from './auth.schema.js';

export const workshops = appSchema.table(
  'workshops',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    slug: varchar('slug', { length: 80 }).notNull().unique(),
    title: text('title').notNull(),
    capacity: integer('capacity').notNull(),
    available: integer('available').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'workshops_title_length',
      sql`char_length(btrim(${table.title})) between 1 and 200`,
    ),
    check('workshops_capacity_positive', sql`${table.capacity} > 0`),
    check(
      'workshops_available_valid',
      sql`${table.available} between 0 and ${table.capacity}`,
    ),
  ],
);

export const idempotencyRequests = appSchema.table(
  'idempotency_requests',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    operation: varchar('operation', { length: 32 }).notNull(),
    key: uuid('key').notNull(),
    requestHash: char('request_hash', { length: 64 }).notNull(),
    statusCode: smallint('status_code'),
    responseBody: jsonb('response_body').$type<ReservationBody>(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique('idempotency_requests_scope_key_unique').on(
      table.actorId,
      table.operation,
      table.key,
    ),
    check(
      'idempotency_requests_operation_valid',
      sql`${table.operation} = 'reserve:v1'`,
    ),
    check(
      'idempotency_requests_status_valid',
      sql`${table.statusCode} in (201, 404, 409)`,
    ),
    check(
      'idempotency_requests_response_paired',
      sql`
      (${table.statusCode} is null and ${table.responseBody} is null)
      or (${table.statusCode} is not null and ${table.responseBody} is not null)
    `,
    ),
  ],
);

export const reservations = appSchema.table(
  'reservations',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    workshopId: uuid('workshop_id')
      .notNull()
      .references(() => workshops.id, { onDelete: 'restrict' }),
    requestId: uuid('request_id')
      .notNull()
      .unique()
      .references(() => idempotencyRequests.id, { onDelete: 'restrict' }),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    quantity: integer('quantity').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'reservations_quantity_valid',
      sql`${table.quantity} between 1 and 10`,
    ),
    index('reservations_workshop_id_idx').on(table.workshopId),
    index('reservations_actor_id_idx').on(table.actorId),
  ],
);
