import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { snapshotForUser } from "@/lib/profile";
import { discoveriesForSnapshot } from "@/lib/insights";

export const dynamic = "force-dynamic";

/** Fresh snapshot for the signed-in user's saved birth details (no persistence). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Please sign in to continue.", 401);

  try {
    const snapshot = await snapshotForUser(user.id, Date.now(), false);
    if (!snapshot) return jsonError("Save your birth details first.", 404);
    const discoveries = discoveriesForSnapshot(snapshot, "today");
    return NextResponse.json(
      { ok: true, snapshot, discoveries },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    console.error("rank refresh failed", error);
    return jsonError("We couldn't refresh your rank right now.", 500);
  }
}
