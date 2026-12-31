import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import Footer from "@/components/Footer";
import DashboardClient from "@/components/app/DashboardClient";
import Onboarding from "@/components/app/Onboarding";
import { getSessionUser } from "@/lib/auth";
import { getProfile, listSnapshots } from "@/lib/db";
import { getModelIndex, getWorld } from "@/lib/model";
import { listPublicMoments } from "@/lib/moments";
import { discoveriesForSnapshot } from "@/lib/insights";
import { snapshotForUser, toPublicProfile, toPublicSnapshot } from "@/lib/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your dashboard",
  description: "Your live rank among everyone alive, your age clock and your life in time.",
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/app");

  const profileRow = await getProfile(user.id);
  const headerUser = { displayName: user.displayName, email: user.email };

  if (!profileRow) {
    const countries = getModelIndex()
      .locations.filter((l) => l.id !== getModelIndex().worldId)
      .map(({ id, name, iso2, iso3, aliases }) => ({ id, name, iso2, iso3, aliases }));
    return (
      <>
        <AppHeader user={headerUser} />
        <main>
          <Onboarding user={headerUser} countries={countries} />
        </main>
        <Footer />
      </>
    );
  }

  let snapshot = null;
  try {
    snapshot = await snapshotForUser(user.id, Date.now(), true);
  } catch (error) {
    console.error("dashboard snapshot failed", error);
  }

  if (!snapshot) {
    return (
      <>
        <AppHeader user={headerUser} />
        <main className="mx-auto max-w-2xl px-5 py-24 text-center">
          <h1 className="font-display text-4xl text-cream">We couldn&apos;t place you just now.</h1>
          <p className="mt-4 text-fog">
            Something went wrong while building your snapshot. Please refresh the page in a moment.
          </p>
        </main>
        <Footer />
      </>
    );
  }

  const snapshots = (await listSnapshots(user.id, 14)).map(toPublicSnapshot);
  const moments = await listPublicMoments(user.id);
  const discoveries = discoveriesForSnapshot(snapshot, "today");
  const modelStartDate = `${getWorld().startYear}-01-01`;
  const minMomentDate = profileRow.birth_date > modelStartDate ? profileRow.birth_date : modelStartDate;

  return (
    <>
      <AppHeader user={headerUser} />
      <main>
        <DashboardClient
          snapshot={snapshot}
          profile={toPublicProfile(profileRow)}
          user={headerUser}
          snapshots={snapshots}
          moments={moments}
          minMomentDate={minMomentDate}
          discoveries={discoveries}
        />
      </main>
      <Footer />
    </>
  );
}
