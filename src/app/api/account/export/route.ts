import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getProfile, listSnapshots } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { listPublicMoments } from "@/lib/moments";
import { toPublicProfile, toPublicSnapshot } from "@/lib/profile";

export const dynamic = "force-dynamic";

/** Download everything Life Index stores about the signed-in user. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  const profile = await getProfile(user.id);
  const snapshots = await listSnapshots(user.id, 500);
  const moments = await listPublicMoments(user.id);
  const payload = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email, displayName: user.displayName, createdAt: user.createdAt },
    birthProfile: profile ? toPublicProfile(profile) : null,
    trackedSnapshots: snapshots.map(toPublicSnapshot),
    savedMoments: moments,
    notes: [
      "Life Index stores only the account, birth details, tracked daily ranks and saved moments listed here.",
      "Passwords are stored as bcrypt hashes, never in plain text.",
      "Ranks are estimates from UN World Population Prospects 2024, not civil-registry records.",
    ],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="life-index-export.json"`,
      "Cache-Control": "no-store",
    },
  });
}
