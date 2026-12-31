import { destroyCurrentSession, deleteUser, findUserById, getSessionUser, verifyPassword } from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Permanently delete the account, profile, tracked snapshots and sessions. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  const limit = rateLimit(clientKey(req, "delete-account"), 5, 10 * 60_000);
  if (!limit.ok) return jsonError("Too many attempts. Please wait a few minutes and try again.", 429);

  const body = (await readJson(req)) as { password?: unknown; confirmation?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  const confirmation = typeof body?.confirmation === "string" ? body.confirmation.trim() : "";

  if (confirmation !== "DELETE") {
    return jsonError('Type DELETE exactly to confirm account deletion.', 400);
  }

  const row = await findUserById(user.id);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return jsonError("Your password is incorrect.", 401);
  }

  await deleteUser(user.id);
  await destroyCurrentSession();
  return jsonOk({ message: "Your account and all saved data have been deleted." });
}
