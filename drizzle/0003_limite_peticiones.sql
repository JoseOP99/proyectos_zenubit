CREATE TABLE "zenubit_demo"."attempts" (
	"bucket" text PRIMARY KEY NOT NULL,
	"hits" integer DEFAULT 0 NOT NULL,
	"expires" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "attempts_expiry" ON "zenubit_demo"."attempts" USING btree ("expires");