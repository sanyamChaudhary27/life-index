import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import Footer from "@/components/Footer";
import ExploreClient from "@/components/app/ExploreClient";
import { getSessionUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { getModelIndex } from "@/lib/model";
import { discoveriesForSnapshot } from "@/lib/insights";
import { profileToBirthInput, toPublicProfile } from "@/lib/profile";
import { buildSnapshot } from "@/lib/snapshot";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore — what-if studio",
  description: "See where another birth date, minute, time zone or country would place you among everyone alive today.",
};

export default async function ExplorePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/app/explore");

  const profileRow = await getProfile(user.id);
  if (!profileRow) redirect("/app");

  const now = Date.now();
  let baseline = null;
  try {
    baseline = buildSnapshot(profileToBirthInput(profileRow), now, { includeTrajectory: false });
  } catch (error) {
    console.error("explore baseline failed", error);
  }

  const headerUser = { displayName: user.displayName, email: user.email };

  if (!baseline) {
    return (
      <>
        <AppHeader user={headerUser} />
        <main className="mx-auto max-w-2xl px-5 py-24 text-center">
          <h1 className="font-display text-4xl text-cream">We couldn&apos;t load your baseline just now.</h1>
          <p className="mt-4 text-fog">Please refresh the page in a moment.</p>
        </main>
        <Footer />
      </>
    );
  }

  const baselineDiscoveries = discoveriesForSnapshot(baseline, "today");
  const index = getModelIndex();
  const countries = index.locations
    .filter((l) => l.id !== index.worldId)
    .map(({ id, name, iso2, iso3, aliases }) => ({ id, name, iso2, iso3, aliases }));

  return (
    <>
      <AppHeader user={headerUser} />
      <main>
        <ExploreClient
          baseline={baseline}
          baselineDiscoveries={baselineDiscoveries}
          profile={toPublicProfile(profileRow)}
          countries={countries}
          currentYear={new Date(now).getUTCFullYear()}
          worldId={index.worldId}
        />
      </main>
      <Footer />
    </>
  );
}
