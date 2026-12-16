import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "./index";
import { attempts } from "./schema";

/**
 * Limite de peticiones por IP, con ventana fija.
 *
 * El conteo vive en Neon porque en Vercel cada peticion puede caer en una
 * instancia distinta: un contador en memoria no se comparte entre ellas.
 */
export const quotas = {
  // Claves y codigos: frena la fuerza bruta.
  secret: { max: 10, windowMs: 10 * 60_000 },
  // Acciones que crean una sesion nueva: frena el llenado de la tabla.
  create: { max: 12, windowMs: 60 * 60_000 },
  // Lectura periódica de cocina, agenda y catálogos ya creados.
  read: { max: 3600, windowMs: 60 * 60_000 },
  // Uso normal de la demo.
  write: { max: 240, windowMs: 60 * 60_000 },
} as const;

export type Quota = keyof typeof quotas;

/** IP del visitante segun las cabeceras que pone Vercel. */
export function clientOf(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "desconocida";
}

const memory = new Map<string, { hits: number; until: number }>();

/**
 * Suma una peticion y responde si todavia esta dentro del limite.
 * `offline` usa memoria local, para desarrollo sin base.
 */
export async function allow(quota: Quota, client: string, offline = false) {
  const { max, windowMs } = quotas[quota];
  const window = Math.floor(Date.now() / windowMs);
  const until = (window + 1) * windowMs;
  const bucket = createHash("sha256").update(`${quota}:${window}:${client}`).digest("hex");

  if (offline) {
    for (const [id, row] of memory) if (row.until <= Date.now()) memory.delete(id);
    const row = memory.get(bucket) ?? { hits: 0, until };
    row.hits += 1;
    memory.set(bucket, row);
    return { ok: row.hits <= max, retryAfter: Math.ceil((until - Date.now()) / 1000) };
  }

  const [row] = await getDb().insert(attempts)
    .values({ bucket, hits: 1, expires: new Date(until) })
    .onConflictDoUpdate({ target: attempts.bucket, set: { hits: sql`${attempts.hits} + 1` } })
    .returning({ hits: attempts.hits });

  return { ok: (row?.hits ?? 1) <= max, retryAfter: Math.ceil((until - Date.now()) / 1000) };
}
