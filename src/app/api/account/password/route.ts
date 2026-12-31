import {
  deleteOtherSessions,
  findUserById,
  getSessionUser,
  updatePassword,
  verifyPassword,
} from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { changePasswordSchema, firstIssue } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  const limit = rateLimit(clientKey(req, "change-password"), 10, 10 * 60_000);
  if (!limit.ok) return jsonError("Too many attempts. Please wait a few minutes and try again.", 429);

  const parsed = changePasswordSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  const row = await findUserById(user.id);
  if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    return jsonError("Your current password is incorrect.", 401);
  }

  await updatePassword(user.id, parsed.data.newPassword);
  await deleteOtherSessions(user.id);
  return jsonOk({ message: "Password updated. Other devices have been signed out." });
}
