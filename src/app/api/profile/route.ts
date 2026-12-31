import { getSessionUser } from "@/lib/auth";
import { upsertProfile } from "@/lib/db";
import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { getModelIndex } from "@/lib/model";
import { toPublicProfile } from "@/lib/profile";
import { buildSnapshot, BirthInFutureError } from "@/lib/snapshot";
import { birthProfileSchema, firstIssue } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Create or update the signed-in user's birth details. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);

  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  const parsed = birthProfileSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  const { birthDate, birthTime, timeZone, countryId, sex } = parsed.data;
  const country = getModelIndex().locations.find((l) => l.id === countryId);
  if (!country) return jsonError("We don't have population data for that country.", 400);

  try {
    const row = await upsertProfile(user.id, {
      birthDate,
      birthTime,
      timeZone,
      countryId,
      countryName: country.name,
      sex,
    });

    // Validate that a snapshot can actually be built before reporting success.
    const snapshot = buildSnapshot({ birthDate, birthTime, timeZone, countryId, sex }, Date.now(), {
      includeTrajectory: false,
    });

    return jsonOk({
      profile: toPublicProfile(row),
      snapshot,
    });
  } catch (error) {
    if (error instanceof BirthInFutureError) {
      return jsonError("Your birth date can't be in the future.", 400);
    }
    console.error("profile save failed", error);
    return jsonError("We couldn't save your birth details right now. Please try again.", 500);
  }
}
