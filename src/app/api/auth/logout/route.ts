import { destroyCurrentSession } from "@/lib/auth";
import { isSameOrigin, jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError("Cross-site request blocked", 403);
  await destroyCurrentSession();
  return jsonOk({});
}
