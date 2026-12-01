CREATE SCHEMA "app";
--> statement-breakpoint
CREATE TABLE "app"."workshops" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"slug" varchar(80) NOT NULL UNIQUE,
	"title" text NOT NULL,
	"capacity" integer NOT NULL,
	"available" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workshops_title_length" CHECK (char_length(btrim("title")) between 1 and 200),
	CONSTRAINT "workshops_capacity_positive" CHECK ("capacity" > 0),
	CONSTRAINT "workshops_available_valid" CHECK ("available" between 0 and "capacity")
);
