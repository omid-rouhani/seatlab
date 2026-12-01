CREATE TABLE "app"."idempotency_requests" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"actor_id" uuid NOT NULL,
	"operation" varchar(32) NOT NULL,
	"key" uuid NOT NULL,
	"request_hash" char(64) NOT NULL,
	"status_code" smallint,
	"response_body" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "idempotency_requests_scope_key_unique" UNIQUE("actor_id","operation","key"),
	CONSTRAINT "idempotency_requests_operation_valid" CHECK ("operation" = 'reserve:v1'),
	CONSTRAINT "idempotency_requests_status_valid" CHECK ("status_code" in (201, 404, 409)),
	CONSTRAINT "idempotency_requests_response_paired" CHECK (
      ("status_code" is null and "response_body" is null)
      or ("status_code" is not null and "response_body" is not null)
    )
);
--> statement-breakpoint
CREATE TABLE "app"."reservations" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"workshop_id" uuid NOT NULL,
	"request_id" uuid NOT NULL UNIQUE,
	"actor_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_quantity_valid" CHECK ("quantity" between 1 and 10)
);
--> statement-breakpoint
CREATE INDEX "reservations_workshop_id_idx" ON "app"."reservations" ("workshop_id");--> statement-breakpoint
ALTER TABLE "app"."reservations" ADD CONSTRAINT "reservations_workshop_id_workshops_id_fkey" FOREIGN KEY ("workshop_id") REFERENCES "app"."workshops"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "app"."reservations" ADD CONSTRAINT "reservations_request_id_idempotency_requests_id_fkey" FOREIGN KEY ("request_id") REFERENCES "app"."idempotency_requests"("id") ON DELETE RESTRICT;