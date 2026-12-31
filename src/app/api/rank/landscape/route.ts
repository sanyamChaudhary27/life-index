import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getLocation, getModelIndex, isKnownLocation, getWorld } from "@/lib/model";
import { MS_PER_DAY, populationAt, rankAt } from "@/lib/engine";

export const dynamic = "force-dynamic";

/**
 * "A year of birthdays": today's seniority rank for someone born on each day
 * of a given year, showing how much a single year of births moves your place.
 */
export async function GET(req: Request) {
  const limit = rateLimit(clientKey(req, "landscape"), 120, 60_000);
  if (!limit.ok) return jsonError("Too many requests. Give it a few seconds.", 429);

  const url = new URL(req.url);
  const now = Date.now();
  const currentYear = new Date(now).getUTCFullYear();
  const year = Number(url.searchParams.get("year"));
  const countryId = Number(url.searchParams.get("countryId") || getModelIndex().worldId);

  if (!Number.isInteger(year) || year < 1900 || year > currentYear) {
    return jsonError("Choose a year between 1900 and today.", 400);
  }
  if (!Number.isInteger(countryId) || !isKnownLocation(countryId)) {
    return jsonError("Unknown country.", 400);
  }

  const model = countryId === getWorld().id ? getWorld() : getLocation(countryId);
  const start = Date.UTC(year, 0, 1, 12, 0, 0);
  const end = Date.UTC(year + 1, 0, 1);
  const points: { date: string; day: number; rank: number; olderShare: number }[] = [];

  for (let t = start; t < end; t += MS_PER_DAY) {
    if (t > now) break;
    const r = rankAt(model, "total", t, now);
    points.push({
      date: new Date(t).toISOString().slice(0, 10),
      day: Math.floor((t - start) / MS_PER_DAY) + 1,
      rank: r.seniorityRank,
      olderShare: r.olderShare,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      year,
      countryId: model.id,
      countryName: model.name,
      total: Math.round(populationAt(model, now)),
      points,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
