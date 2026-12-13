CREATE SCHEMA IF NOT EXISTS "zenubit_demo";
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "zenubit_demo"."sessions" (
	"digest" text PRIMARY KEY NOT NULL,
	"expires" timestamp with time zone NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sessions_expiry" ON "zenubit_demo"."sessions" USING btree ("expires");
