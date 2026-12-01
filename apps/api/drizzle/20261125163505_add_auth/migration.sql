CREATE TABLE "app"."auth_sessions" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"token_hash" varchar(43) NOT NULL UNIQUE,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_active_at" timestamp with time zone NOT NULL,
	"mfa" varchar(16),
	"metadata" jsonb,
	CONSTRAINT "auth_sessions_expiry_valid" CHECK ("expires_at" > "created_at"),
	CONSTRAINT "auth_sessions_mfa_valid" CHECK ("mfa" in ('pending', 'verified')),
	CONSTRAINT "auth_sessions_hash_length" CHECK (char_length("token_hash") = 43)
);
--> statement-breakpoint
CREATE TABLE "app"."users" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"email" varchar(254) NOT NULL UNIQUE,
	"display_name" varchar(80) NOT NULL,
	"password_hash" text,
	"enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_normalized" CHECK ("email" = lower(btrim("email"))),
	CONSTRAINT "users_display_name_valid" CHECK (char_length(btrim("display_name")) > 0),
	CONSTRAINT "users_enabled_has_password" CHECK (not "enabled" or "password_hash" is not null)
);
--> statement-breakpoint
-- Preserve existing reservation identities before validating the new foreign keys.
-- These accounts cannot sign in until the separate password seed enables them.
INSERT INTO "app"."users" ("id", "email", "display_name") VALUES
  ('019ad0b7-7900-7000-8000-000000000001', 'customer-a@seatlab.test', 'Customer A'),
  ('019ad0b7-7900-7000-8000-000000000002', 'customer-b@seatlab.test', 'Customer B');
--> statement-breakpoint
CREATE INDEX "auth_sessions_user_id_idx" ON "app"."auth_sessions" ("user_id");--> statement-breakpoint
CREATE INDEX "auth_sessions_expires_at_idx" ON "app"."auth_sessions" ("expires_at");--> statement-breakpoint
CREATE INDEX "reservations_actor_id_idx" ON "app"."reservations" ("actor_id");--> statement-breakpoint
ALTER TABLE "app"."auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "app"."idempotency_requests" ADD CONSTRAINT "idempotency_requests_actor_id_users_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "app"."users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "app"."reservations" ADD CONSTRAINT "reservations_actor_id_users_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "app"."users"("id") ON DELETE RESTRICT;
