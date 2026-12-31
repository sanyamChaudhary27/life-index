import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthScreen from "@/components/AuthScreen";
import { getSessionUser } from "@/lib/auth";
import { liveStats } from "@/lib/engine";
import { getWorld } from "@/lib/model";
import { safeNext } from "@/lib/nav";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a free Life Index account and save your place among everyone alive.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const sp = await searchParams;
  const next = safeNext(Array.isArray(sp.next) ? sp.next[0] : sp.next);
  let authed = false;
  try {
    authed = !!(await getSessionUser());
  } catch {
    authed = false;
  }
  if (authed) redirect(next ?? "/app");

  return <AuthScreen mode="register" next={next} live={liveStats(getWorld(), Date.now())} />;
}
