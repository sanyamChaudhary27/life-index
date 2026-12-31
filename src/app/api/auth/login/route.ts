import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { firstIssue, loginSchema } from "@/lib/validation";
import { createSession, findUserByEmail, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);

  const ipLimit = rateLimit(clientKey(req, "login"), 20, 10 * 60_000);
  if (!ipLimit.ok) return jsonError("Too many sign-in attempts. Please wait a few minutes and try again.", 429);

  const parsed = loginSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  const { email, password } = parsed.data;
  const emailLimit = rateLimit(`login-email:${email}`, 8, 10 * 60_000);
  if (!emailLimit.ok) return jsonError("Too many sign-in attempts for this account. Please wait a few minutes.", 429);

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return jsonError("That email and password don't match. Please try again.", 401);
  }

  await createSession(user.id);
  return jsonOk({ user: { id: user.id, email: user.email, displayName: user.display_name } });
}
