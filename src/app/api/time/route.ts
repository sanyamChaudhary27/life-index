import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Server clock reading for the client's NTP-style offset estimate. */
export function GET() {
  const t1 = Date.now();
  return NextResponse.json(
    { t1, iso: new Date(t1).toISOString() },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
