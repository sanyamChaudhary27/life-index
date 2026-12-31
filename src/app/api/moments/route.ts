import { getSessionUser } from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { listPublicMoments, saveMomentForUser } from "@/lib/moments";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { firstIssue, momentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** List the signed-in user's saved moments. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);
  return jsonOk({ moments: await listPublicMoments(user.id) });
}

/** Save a named snapshot for a particular past date and occasion. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked.", 403);

  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  const limit = rateLimit(clientKey(req, "moments-create"), 40, 10 * 60_000);
  if (!limit.ok) {
    return jsonError("You're saving moments quickly — give it a minute and try again.", 429);
  }

  const parsed = momentSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  let result;
  try {
    result = await saveMomentForUser(user.id, parsed.data);
  } catch (error) {
    console.error("save moment failed", error);
    return jsonError("We couldn't save that moment just now. Please try again.", 500);
  }
  if (!result.ok) return jsonError(result.error, 400);

  return jsonOk({ moment: result.moment }, 201);
}
