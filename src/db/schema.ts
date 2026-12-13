import { index, jsonb, pgSchema, timestamp, integer, text } from "drizzle-orm/pg-core";
import type { Trial } from "../trial";

export const demos = pgSchema("zenubit_demo");

export const sessions = demos.table("sessions", {
  digest: text().primaryKey(),
  expires: timestamp({ withTimezone: true }).notNull(),
  revision: integer().notNull().default(0),
  data: jsonb().$type<Trial>().notNull(),
}, table => [index("sessions_expiry").on(table.expires)]);

export const examples = demos.table("examples", {
  position: integer().primaryKey(),
  customer: text().notNull(),
});
