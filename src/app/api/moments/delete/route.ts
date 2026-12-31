import { getSessionUser } from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { removeMoment } from "@/lib/moments";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { deleteMomentSchema, firstIssue } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Remove one of the signed-in user's saved moments by its reference ID. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked.", 403);

  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  const limit = rateLimit(clientKey(req, "moments-delete"), 60, 10 * 60_000);
  if (!limit.ok) {
    return jsonError("Too many requests — give it a minute and try again.", 429);
  }

  const parsed = deleteMomentSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  const removed = await removeMoment(user.id, parsed.data.identifier);
  if (!removed) {
    return jsonError("That moment doesn't exist — it may already have been removed.", 404);
  }
  return jsonOk({ identifier: parsed.data.identifier });
}
