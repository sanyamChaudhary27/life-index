import { getSessionUser, updateDisplayName } from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/http";
import { firstIssue, updateNameSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  const parsed = updateNameSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

  await updateDisplayName(user.id, parsed.data.displayName);
  return jsonOk({ displayName: parsed.data.displayName });
}
