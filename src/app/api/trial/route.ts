import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse, connection } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { purgeExpired } from "@/db/cleanup";
import { getDb } from "@/db";
import { examples, sessions } from "@/db/schema";
import { businesses, change, nameOf, seed } from "@/trial";

const local = process.env.NODE_ENV === "development" && process.env.DEMO_MEMORY === "1";
type Session = typeof sessions.$inferSelect;
const cache = new Map<string, Session>();
const hash = (key: string) => createHash("sha256").update(key).digest("hex");
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
function respond(row?: Session) {
  const trial = row && { ...row.data, revision: row.revision, expires: row.expires };
  return NextResponse.json({ trial: trial ?? null, local }, { headers: { "Cache-Control": "private, no-store" } });
}
async function clean() {
  const now = new Date();
  if (local) {
    for (const [id, row] of cache) if (row.expires <= now) cache.delete(id);
  } else await purgeExpired();
}
async function read(request: NextRequest) {
  const token = request.cookies.get("zen_trial")?.value;
  if (!token) return;
  const digest = hash(token);
  if (local) return cache.get(digest);
  const [row] = await getDb().select().from(sessions).where(and(
    eq(sessions.digest, digest), gt(sessions.expires, new Date())
  ));
  return row;
}
export async function GET(request: NextRequest) {
  await connection();
  try {
    if (local) await clean();
    return respond(await read(request));
  } catch { return fail("No se pudo consultar Neon.", 503); }
}
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin ||
      request.headers.get("content-type") !== "application/json") return fail("Origen inválido", 403);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Solicitud inválida");
  try {
    await clean();
    const row = await read(request);
    if (body.action === "start" && !row) {
      const token = randomBytes(32).toString("hex");
      let name;
      try { name = nameOf(body.name); } catch { return fail("Nombre inválido."); }
      const customers = local ? ["Laura Ruiz", "Mateo Díaz", "Sara Gil"] :
        (await getDb().select().from(examples).orderBy(examples.position).limit(3)).map(row => row.customer);
      const session = { digest: hash(token), expires: new Date(Date.now() + 48 * 3600000), revision: 0, data: seed(name, customers) };
      if (local) cache.set(session.digest, session);
      else await getDb().insert(sessions).values(session);
      const response = respond(session);
      response.cookies.set("zen_trial", token, { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", expires: session.expires, path: "/" });
      return response;
    }
    if (!row) return fail("La prueba venció. Recarga para iniciar otra.", 401);
    const conflict = () => fail("La sesión cambió. Recarga antes de continuar.", 409);
    if (row.revision !== body.revision) return conflict();
    const condition = and(eq(sessions.digest, row.digest), eq(sessions.revision, row.revision), gt(sessions.expires, new Date()));
    if (body.action === "reset") {
      if (local) cache.delete(row.digest);
      else if (!(await getDb().delete(sessions).where(condition).returning()).length) return conflict();
      const response = respond();
      response.cookies.delete("zen_trial");
      return response;
    }
    const business = businesses.find(b => b.id === body.business);
    if (!business) return fail("Negocio inválido.");
    const data = structuredClone(row.data);
    try { change(data, business, body); }
    catch (error) { return fail(error instanceof Error ? error.message : "Datos inválidos."); }
    const next = { ...row, data, revision: row.revision + 1 };
    if (local) cache.set(row.digest, next);
    else if (!(await getDb().update(sessions).set({data, revision: next.revision}).where(condition).returning()).length) return conflict();
    return respond(next);
  } catch { return fail("No se pudo guardar en Neon. Verifica la conexión y la migración.", 503); }
}
