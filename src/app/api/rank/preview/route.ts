import { NextResponse } from "next/server";
import { jsonError, isSameOrigin, readJson } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { birthProfileSchema, firstIssue } from "@/lib/validation";
import { isKnownLocation } from "@/lib/model";
import { buildSnapshot, BirthInFutureError } from "@/lib/snapshot";
import { discoveriesForSnapshot } from "@/lib/insights";

export const dynamic = "force-dynamic";

/**
 * Compute a rank snapshot for arbitrary birth details without saving anything.
 * Used by the landing-page quick look and by the Explore what-if studio.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);

  const limit = rateLimit(clientKey(req, "rank-preview"), 120, 60_000);
  if (!limit.ok) return jsonError("You're exploring faster than we can count. Give it a few seconds.", 429);

  const body = await readJson(req);
  const parsed = birthProfileSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  const { birthDate, birthTime, timeZone, countryId, sex } = parsed.data;
  if (!isKnownLocation(countryId)) return jsonError("We don't have population data for that country yet.", 400);

  const includeTrajectory = (body as { includeTrajectory?: unknown } | null)?.includeTrajectory !== false;

  try {
    const snapshot = buildSnapshot({ birthDate, birthTime, timeZone, countryId, sex }, Date.now(), { includeTrajectory });
    const discoveries = discoveriesForSnapshot(snapshot, "today");
    return NextResponse.json({ ok: true, snapshot, discoveries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof BirthInFutureError) {
      return jsonError("Your birth date can't be in the future.", 400);
    }
    console.error("rank preview failed", error);
    return jsonError("We couldn't compute that placement. Please check your details.", 500);
  }
}
