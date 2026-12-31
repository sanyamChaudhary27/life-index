import QuickRankForm from "./QuickRankForm";
import WorldObservatory from "./WorldObservatory";
import type { WorldLive } from "@/lib/engine";
import type { CountryOption } from "@/lib/location-types";

export default function Hero({ live, countries }: { live: WorldLive; countries: CountryOption[] }) {
  return (
    <section className="relative pb-16 pt-28 sm:pb-24 sm:pt-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] xl:gap-16">
          {/* Left: message + form */}
          <div className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="chip !border-mint/25 !bg-mint/[0.06] !text-mint">
                <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse-dot" />
                Live estimate
              </span>
              <span className="chip">UN World Population Prospects 2024</span>
            </div>

            <h1 className="mt-6 font-display text-[3.35rem] leading-[0.93] tracking-[-0.025em] text-cream sm:text-[4.5rem] xl:text-[5.25rem]">
              Where do you stand
              <br className="hidden sm:block" /> in the{" "}
              <em className="text-gradient-gold italic">story of us?</em>
            </h1>

            <p className="mt-6 max-w-xl text-[1.02rem] leading-relaxed text-fog sm:text-[1.1rem]">
              You arrived at one exact moment in humanity&apos;s story — a date, a minute, a time zone. Life Index
              places you inside today&apos;s living population and shows your rank ticking in real time.
            </p>

            <div className="mt-8">
              <QuickRankForm countries={countries} />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.78rem] text-fog-dim">
              <span className="inline-flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-gold" /> 8.30 billion people in the model
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-mint" /> 237 countries &amp; areas
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-sky" /> 1900 → 2100 age structures
              </span>
            </div>
          </div>

          {/* Right: world observatory */}
          <div className="animate-fade-up lg:sticky lg:top-28" style={{ animationDelay: "160ms" }}>
            <WorldObservatory initial={live} />
            <div className="mt-5 flex items-start gap-3 px-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
              <p className="text-[0.82rem] leading-relaxed text-fog">
                <span className="font-semibold text-cream/90">How your rank is defined:</span> the number of people
                alive right now who were born before you, plus one. The oldest living person is{" "}
                <span className="font-semibold text-cream/90">#1</span>; a newborn enters near the other end. As older
                generations pass, your number only gets smaller.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
