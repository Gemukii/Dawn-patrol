import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

import { BERA_TAG } from "@/lib/bera";

/** Constant-time comparison of two strings (hashed first so lengths match). */
function sameSecret(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/**
 * Called by the Vercel cron in vercel.json shortly after Météo-France
 * publishes the new bulletins (around 16:00 Paris time), so the site does not
 * wait for the hourly revalidation. Vercel sends `Authorization: Bearer
 * $CRON_SECRET`; without that secret configured the route refuses every call.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || !sameSecret(header, `Bearer ${secret}`)) {
    return new Response("Unauthorized", { status: 401 });
  }
  revalidateTag(BERA_TAG, "max");
  return Response.json({ revalidated: BERA_TAG, at: new Date().toISOString() });
}
