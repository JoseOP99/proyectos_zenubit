CREATE TABLE IF NOT EXISTS "zenubit_demo"."examples" (
	"position" integer PRIMARY KEY NOT NULL,
	"customer" text NOT NULL
);
--> statement-breakpoint
INSERT INTO "zenubit_demo"."examples" ("position", "customer")
VALUES (0, 'Laura Ruiz'), (1, 'Mateo Díaz'), (2, 'Sara Gil')
ON CONFLICT ("position") DO NOTHING;
