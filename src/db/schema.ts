/**
 * Esquema de la base de datos (Drizzle ORM).
 *
 * Cada tabla se define aqui y luego se genera la migracion con:
 *   npm run db:generate   -> crea el SQL en /drizzle
 *   npm run db:migrate    -> lo aplica en Neon
 *
 * Ejemplo (descomentar y ajustar cuando definamos el modelo real):
 *
 * import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
 *
 * export const proyectos = pgTable('proyectos', {
 *   id: serial('id').primaryKey(),
 *   nombre: text('nombre').notNull(),
 *   creadoEn: timestamp('creado_en').defaultNow().notNull(),
 * });
 */

export {};
