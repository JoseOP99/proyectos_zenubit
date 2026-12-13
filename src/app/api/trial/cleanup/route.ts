import { connection } from "next/server";
import { purgeExpired } from "@/db/cleanup";

export async function GET(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return Response.json({ error: "Acceso restringido" }, { status: 403 });
  }
  await purgeExpired();
  return Response.json({ ok: true });
}
