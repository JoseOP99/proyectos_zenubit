import { connection, NextResponse } from "next/server";
import { getSql } from "@/db";

/**
 * Comprueba que la app puede hablar con Neon.
 * GET /api/health
 *
 * Responde solo si la conexion vive o no: ni version del motor ni detalle del
 * error, que solo le sirven a quien busque vulnerabilidades conocidas.
 */
export async function GET() {
  await connection();
  try {
    await getSql()`select 1`;
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("health: fallo la conexion a Neon", error);
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
