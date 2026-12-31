import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { firstIssue, registerSchema } from "@/lib/validation";
import { createSession, createUser, findUserByEmail } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);

  const limit = rateLimit(clientKey(req, "register"), 8, 10 * 60_000);
  if (!limit.ok) return jsonError("Too many sign-up attempts. Please try again in a few minutes.", 429);

  const parsed = registerSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  const { email, password, displayName } = parsed.data;
  if (await findUserByEmail(email)) {
    return jsonError("An account with this email already exists. Try signing in instead.", 409);
  }

  try {
    const user = await createUser(email, password, displayName);
    await createSession(user.id);
    return jsonOk(
      { user: { id: user.id, email: user.email, displayName: user.display_name } },
      201,
    );
  } catch (error) {
    const e = error as { code?: string; message?: string };
    if (e.code?.startsWith("SQLITE_CONSTRAINT") || /SQLITE_CONSTRAINT|UNIQUE constraint failed/i.test(e.message ?? "")) {
      return jsonError("An account with this email already exists. Try signing in instead.", 409);
    }
    console.error("register failed", error);
    return jsonError("We couldn't create your account right now. Please try again.", 500);
  }
}
