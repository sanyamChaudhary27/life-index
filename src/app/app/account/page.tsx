import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import Footer from "@/components/Footer";
import AccountClient from "@/components/app/AccountClient";
import { getSessionUser } from "@/lib/auth";
import { countMoments, getProfile, listSnapshots } from "@/lib/db";
import { getModelIndex } from "@/lib/model";
import { toPublicProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account",
  description: "Update your birth details, name and password, export your data or delete your account.",
};

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/app/account");

  const profileRow = await getProfile(user.id);
  if (!profileRow) redirect("/app");

  const countries = getModelIndex()
    .locations.filter((l) => l.id !== getModelIndex().worldId)
    .map(({ id, name, iso2, iso3, aliases }) => ({ id, name, iso2, iso3, aliases }));

  const trackedDays = (await listSnapshots(user.id, 1000)).length;
  const momentsSaved = await countMoments(user.id);
  const headerUser = { displayName: user.displayName, email: user.email };

  return (
    <>
      <AppHeader user={headerUser} />
      <main>
        <AccountClient
          profile={toPublicProfile(profileRow)}
          user={{ displayName: user.displayName, email: user.email, createdAt: user.createdAt }}
          countries={countries}
          stats={{ daysTracked: trackedDays, momentsSaved }}
        />
      </main>
      <Footer />
    </>
  );
}
