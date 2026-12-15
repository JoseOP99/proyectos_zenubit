import { lte } from "drizzle-orm";
import { getDb } from "./index";
import { attempts, sessions } from "./schema";

export async function purgeExpired() {
  const now = new Date();
  await getDb().delete(sessions).where(lte(sessions.expires, now));
  await getDb().delete(attempts).where(lte(attempts.expires, now));
}
