import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

/**
 * Cliente de Neon via HTTP: ideal para serverless (Vercel).
 *
 * Se inicializa de forma perezosa para que el build no falle cuando
 * DATABASE_URL todavia no esta configurada.
 */
let _sql: NeonQueryFunction<false, false> | null = null;

export function getSql() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        'Falta DATABASE_URL. Copia .env.example a .env.local y pega el connection string de Neon.',
      );
    }
    _sql = neon(url);
  }
  return _sql;
}

export function getDb() {
  return drizzle(getSql(), { schema });
}
