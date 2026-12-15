import { index, jsonb, pgSchema, timestamp, integer, text, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { Trial } from "../trial";

export const demos = pgSchema("zenubit_demo");

export const sessions = demos.table("sessions", {
  digest: text().primaryKey(),
  expires: timestamp({ withTimezone: true }).notNull(),
  revision: integer().notNull().default(0),
  data: jsonb().$type<Trial>().notNull(),
}, table => [
  index("sessions_expiry").on(table.expires),
  uniqueIndex("sessions_menu_key").on(sql`(${table.data}->>'menuKey')`).where(sql`${table.data}->>'menuKey' is not null`),
]);

export const examples = demos.table("examples", {
  position: integer().primaryKey(),
  customer: text().notNull(),
});

// Conteo de peticiones por IP y ventana de tiempo. Cada ventana crea su propia
// fila; las vencidas las borra purgeExpired().
export const attempts = demos.table("attempts", {
  bucket: text().primaryKey(),
  hits: integer().notNull().default(0),
  expires: timestamp({ withTimezone: true }).notNull(),
}, table => [index("attempts_expiry").on(table.expires)]);
