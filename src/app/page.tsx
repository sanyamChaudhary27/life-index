import { getSessionUser } from "@/lib/auth";
import { liveStats, timingUncertainty } from "@/lib/engine";
import { getModelIndex, getWorld } from "@/lib/model";
import type { CountryOption } from "@/lib/location-types";
import SiteHeader from "@/components/SiteHeader";
import Footer from "@/components/Footer";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import BentoSection from "@/components/landing/BentoSection";
import PrecisionSection, { type PrecisionRow } from "@/components/landing/PrecisionSection";
import DataSection from "@/components/landing/DataSection";
import FaqSection from "@/components/landing/FaqSection";
import FinalCta from "@/components/landing/FinalCta";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const world = getWorld();
  const index = getModelIndex();
  const now = Date.now();
  const live = liveStats(world, now);

  let authed = false;
  try {
    authed = !!(await getSessionUser());
  } catch {
    authed = false;
  }

  const countries: CountryOption[] = index.locations
    .filter((l) => l.id !== index.worldId)
    .map(({ id, name, iso2, iso3, aliases }) => ({ id, name, iso2, iso3, aliases }));

  const year = live.year;
  const precisionRows: PrecisionRow[] = [
    {
      title: "Minute recorded",
      example: `14 May ${year} · 14:37, your birthplace's time zone`,
      window: "Birth instant known to about ±30 seconds",
      margin: timingUncertainty(world, "total", year, 60),
      note: "95% rank margin",
      highlight: true,
    },
    {
      title: "Date only",
      example: `14 May ${year} · time unknown`,
      window: "Birth instant known to about ±12 hours",
      margin: timingUncertainty(world, "total", year, 86_400),
      note: "95% rank margin",
    },
    {
      title: "Year only (for comparison)",
      example: `${year} · no month or day`,
      window: "Birth instant known to about ±6 months",
      margin: timingUncertainty(world, "total", year, 365 * 86_400),
      note: "95% rank margin",
    },
  ];

  return (
    <>
      <SiteHeader authed={authed} />
      <main>
        <Hero live={live} countries={countries} />
        <HowItWorks />
        <BentoSection />
        <PrecisionSection rows={precisionRows} />
        <DataSection />
        <FaqSection />
        <FinalCta authed={authed} />
      </main>
      <Footer />
    </>
  );
}
