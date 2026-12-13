import { connection, NextResponse } from 'next/server';
import { getSql } from '@/db';

// Comprueba que la app puede hablar con Neon.
// GET /api/health
export async function GET() {
  // Next 16 con cacheComponents: espera el request real antes de consultar.
  await connection();

  try {
    const sql = getSql();
    const [row] = await sql`select now() as ahora, version() as version`;
    return NextResponse.json({ ok: true, db: 'neon', ...row });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'error desconocido' },
      { status: 500 },
    );
  }
}
