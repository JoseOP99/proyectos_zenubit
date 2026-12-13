import { lte } from "drizzle-orm";
import { getDb } from "./index";
import { sessions } from "./schema";

export async function purgeExpired() {
  await getDb().delete(sessions).where(lte(sessions.expires, new Date()));
}
