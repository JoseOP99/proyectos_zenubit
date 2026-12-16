import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse, connection } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { purgeExpired } from "@/db/cleanup";
import { allow, clientOf, type Quota } from "@/db/limits";
import { getDb } from "@/db";
import { examples, sessions } from "@/db/schema";
import { businesses, change, nameOf, seed, upgrade, menuView, menuPhone, recordRequest } from "@/trial";

const local = process.env.NODE_ENV === "development" && process.env.DEMO_MEMORY === "1";
type Session = typeof sessions.$inferSelect;
const cache = new Map<string, Session>();
const hash = (key: string) => createHash("sha256").update(key).digest("hex");
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Cuanto cuesta cada accion: crear sesiones y probar claves se limitan fuerte.
function quotaOf(action: unknown): Quota {
  if (action === "issue" || action === "login") return "secret";
  if (action === "explore" || action === "menu") return "read";
  if (action === "start") return "create";
  return "write";
}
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
function current(row?: Session) {
  const business = businesses.find(b => b.id === row?.data.business);
  if (!row || !business || row.expires <= new Date()) return;
  upgrade(row.data, business);
  return row;
}
async function read(token?: string) {
  if (!token) return;
  const digest = hash(token);
  if (local) {
    const row = cache.get(digest);
    return current(row);
  }
  const [row] = await getDb().select().from(sessions).where(and(
    eq(sessions.digest, digest), gt(sessions.expires, new Date())
  ));
  return current(row);
}
export async function GET(request: NextRequest) {
  await connection();
  try {
    if (local) await clean();
    return respond(await read(request.cookies.get("zen_trial")?.value));
  } catch { return fail("No se pudo consultar Neon.", 503); }
}
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin ||
      request.headers.get("content-type") !== "application/json") return fail("Origen inválido", 403);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Solicitud inválida");
  try {
    const limit = await allow(quotaOf(body.action), clientOf(request), local);
    if (!limit.ok) return NextResponse.json(
      { error: "Demasiadas peticiones. Intenta de nuevo en un rato." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
    if (body.action==="requestOrder") {
      const key=body.key;
      let session:Session|undefined;
      if(key){
        if(typeof key!=="string" || !/^[0-9a-f]{32}$/.test(key)) return fail("Enlace inválido.");
        session=local?[...cache.values()].find(s=>s.data.menuKey===key):
          (await getDb().select().from(sessions).where(and(sql`${sessions.data}->>'menuKey' = ${key}`,gt(sessions.expires,new Date()))).limit(1))[0];
      } else if(["ropa","comida-rapida"].includes(body.business)) {
        const cookie=body.preview===true?"zen_explore_"+body.business:"zen_trial";
        session=await read(request.cookies.get(cookie)?.value);
      }
      const row=current(session);
      if(!row || row.data.business!==body.business) return fail("Este enlace ya no está disponible.",404);
      if((row.data.menuPhone??"")!==(body.phone??"") || (row.data.menuPoint??"")!==(body.point??"")) return fail("El destino cambió. Actualiza el carrito.",409);
      const data=structuredClone(row.data);
      let number;
      try { number=recordRequest(data,body); }
      catch(e){return fail(e instanceof Error?e.message:"Revisa los productos.")}
      if(data.requests?.length!==row.data.requests?.length){
        const conflict=()=>fail("La carta cambió. Vuelve a intentar para confirmar.",409);
        const revision=row.revision+1;
        if(local){
          if(cache.get(row.digest)?.revision!==row.revision) return conflict();
          cache.set(row.digest,{...row,data,revision});
        } else if(!(await getDb().update(sessions).set({data,revision}).where(and(
          eq(sessions.digest,row.digest),eq(sessions.revision,row.revision),gt(sessions.expires,new Date())
        )).returning({revision:sessions.revision})).length) return conflict();
      }
      return NextResponse.json({number},{headers:{"Cache-Control":"no-store"}});
    }
    if (body.action === "menu") {
      const key = body.key;
      if (typeof key !== "string" || !/^[0-9a-f]{32}$/.test(key)) return fail("Enlace inválido.");
      const session = local ? [...cache.values()].find(s=>s.data.menuKey===key) :
        (await getDb().select().from(sessions).where(and(
          sql`${sessions.data}->>'menuKey' = ${key}`, gt(sessions.expires,new Date())
        )).limit(1))[0];
      const data = current(session)?.data;
      if (!data || !["panaderia","comida-rapida","ropa"].includes(data.business)) return fail("Esta carta ya no está disponible.",404);
      return NextResponse.json(menuView(data), {headers:{"Cache-Control":"no-store"}});
    }
    if (body.action === "logout") {
      const response = respond();
      response.cookies.delete("zen_trial");
      return response;
    }
    if (body.action === "login") {
      const token = body.code;
      const account = typeof token === "string" && /^[a-f0-9]{64}$/.test(token) && await read(token);
      if (!account) return fail("Código incorrecto o vencido.", 401);
      const response = respond(account);
      response.cookies.set("zen_trial", token, { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", expires: account.expires, path: "/" });
      return response;
    }
    const scope = businesses.find(b => b.id === body.business);
    const publicMode = body.preview === true || body.action === "explore";
    if (publicMode && !scope) return fail("Negocio desconocido.",400);
    const cookie = publicMode ? "zen_explore_" + scope?.id : "zen_trial";
    const row = await read(request.cookies.get(cookie)?.value);
    if (body.action === "explore" && scope) {
      if (row && row.data.business === scope.id) return respond(row);
      const creation=await allow("create",clientOf(request),local);
      if (!creation.ok) return NextResponse.json({error:"Límite de nuevas demos. Inténtalo más tarde."},
        {status:429,headers:{"Retry-After":String(creation.retryAfter)}});
      const token = randomBytes(32).toString("hex");
      const session = {
        digest:hash(token), revision:0, expires:new Date(Date.now()+48*3600000),
        data:seed("Exploración", ["Laura Ruiz","Mateo Díaz","Sara Gil"],scope)
      };
      if (local) {
        await clean();
        cache.set(session.digest,session);
      } else await getDb().insert(sessions).values(session);
      const response = respond(session);
      response.cookies.set(cookie,token,{
        path:"/",sameSite:"lax",httpOnly:true,secure:request.nextUrl.protocol === "https:", expires:session.expires
      });
      return response;
    }
    if (body.action === "issue") {
      const secret = process.env.TRIAL_ADMIN_SECRET;
      if (!secret || secret.length < 32) return fail("Configura la clave de administración.", 503);
      if (typeof body.secret !== "string" || !timingSafeEqual(Buffer.from(hash(secret)), Buffer.from(hash(body.secret)))) return fail("Clave incorrecta.", 403);
      const assigned = businesses.find(b => b.id === body.assigned);
      if (!assigned) return fail("Selecciona el negocio.");
      await clean();
      const token = randomBytes(32).toString("hex");
      let name;
      try { name = nameOf(body.name); } catch { return fail("Nombre inválido."); }
      const customers = local ? ["Laura Ruiz", "Mateo Díaz", "Sara Gil"] :
        (await getDb().select().from(examples).orderBy(examples.position).limit(3)).map(row => row.customer);
      const session = { digest: hash(token), expires: new Date(Date.now() + 48 * 3600000), revision: 0, data: seed(name, customers, assigned) };
      if (local) cache.set(session.digest, session);
      else await getDb().insert(sessions).values(session);
      return NextResponse.json({ code: token }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!row) return fail("La prueba venció. Recarga para iniciar otra.", 401);
    const conflict = () => fail("La sesión cambió. Recarga antes de continuar.", 409);
    if (row.revision !== body.revision || row.expires.toISOString() !== body.expires) return conflict();
    const condition = and(eq(sessions.digest, row.digest), eq(sessions.revision, row.revision), gt(sessions.expires, new Date()));

    const business = businesses.find(b => b.id === body.business);
    if (!business || business.id !== row.data.business) return fail("Cuenta asignada a otro negocio.", 403);
    const data = structuredClone(row.data);
    if (body.action === "publishMenu" || body.action === "closeMenu") {
      if (!["panaderia","comida-rapida","ropa"].includes(data.business)) return fail("Negocio sin carta.");
      if (body.action === "closeMenu") {
        delete data.menuKey;
        delete data.menuPhone;
        delete data.menuPoint;
      } else {
        try {
          if (publicMode && business.id==="panaderia" && body.phone) return fail("Configura el número en un perfil privado.");
          data.menuPhone=menuPhone(body.phone);
          data.menuPoint=business.id!=="panaderia" && body.point ? nameOf(body.point) : undefined;
        } catch (error) { return fail(error instanceof Error ? error.message : "Revisa los datos del punto."); }
        data.menuKey ??= randomBytes(16).toString("hex");
      }
    } else if (body.action === "notify") {
      if (publicMode) return fail("El envío requiere acceso privado.",403);
      const entry = data.records.barberia?.[body.index];
      if (business.id !== "barberia" || !Number.isInteger(body.index) || !entry?.email || !entry.id ||
        entry.status !== "Reservada" || entry.notified) return fail("Selecciona una cita pendiente de aviso.");
      const key = process.env.RESEND_API_KEY;
      const from = process.env.BOOKING_FROM;
      if (!key || !from) return fail("Cita guardada. Configura el remitente y la clave de Resend para enviar el correo.", 503);
      const sent = await fetch("https://api.resend.com/emails", {
        method:"POST",
        headers:{ Authorization:"Bearer " + key, "Content-Type":"application/json", "Idempotency-Key":"appointment-" + entry.id },
        body:JSON.stringify({
          from, to:[entry.email], subject:"Reserva confirmada · Barbería Zenubit",
          text:"Hola, " + entry.customer + ". Tu cita de prueba con " + (entry.barber??"Fernando Mendoza") + " quedó reservada para el " +
            entry.date + " a las " + entry.slot + " (hora de Colombia). Servicio: " + entry.detail + ". Duración: 45 minutos."
        }),
        signal:AbortSignal.timeout(8000)
      }).catch(() => null);
      if (!sent?.ok) return fail("No se confirmó el envío. Conservamos la cita para que puedas reintentar.", 502);
      entry.notified = true;
    } else {
      try { change(data, business, body); }
      catch (error) { return fail(error instanceof Error ? error.message : "Datos inválidos."); }
    }
    const next = { ...row, data, revision: row.revision + 1 };
    if (local) {
      if (cache.get(row.digest)?.revision !== row.revision) return conflict();
      cache.set(row.digest, next);
    }
    else if (!(await getDb().update(sessions).set({data, revision: next.revision}).where(condition).returning()).length) return conflict();
    return respond(next);
  } catch { return fail("No se pudo guardar en Neon. Verifica la conexión y la migración.", 503); }
}
