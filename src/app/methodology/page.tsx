import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import Footer from "@/components/Footer";
import SiteHeader from "@/components/SiteHeader";
import { ArrowRight, BookOpen, Clock, Database, Globe, Info, Lock, Shield, Users } from "@/components/Icons";
import { getSessionUser } from "@/lib/auth";
import { AGE_BUCKETS, liveStats, timingUncertainty } from "@/lib/engine";
import { formatInt } from "@/lib/format";
import { getModelIndex, getWorld } from "@/lib/model";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Methodology",
  description:
    "Exactly how Life Index turns your birth date, time, place and UN World Population Prospects 2024 data into a live rank — including every model assumption and limitation.",
};

const TOC = [
  { id: "rank", label: "What rank means" },
  { id: "precision", label: "Time & precision" },
  { id: "model", label: "The engine" },
  { id: "data", label: "Data & vintage" },
  { id: "limitations", label: "Limitations" },
  { id: "privacy", label: "Privacy & your data" },
];

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-white/[0.07] pt-12 first:border-t-0 first:pt-0">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-display text-[2rem] leading-[1.05] tracking-[-0.015em] text-cream sm:text-[2.5rem]">
        {title}
      </h2>
      <div className="mt-6 space-y-5 text-[0.96rem] leading-[1.8] text-fog">{children}</div>
    </section>
  );
}

function Formula({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-gold/20 bg-gold/[0.045]">
      <div className="num overflow-x-auto px-5 py-4 text-[0.9rem] leading-relaxed text-gold-soft sm:px-6">
        {children}
      </div>
      {note && (
        <figcaption className="border-t border-gold/15 px-5 py-2.5 text-[0.76rem] leading-relaxed text-fog-dim sm:px-6">
          {note}
        </figcaption>
      )}
    </figure>
  );
}

function Em({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-cream">{children}</strong>;
}

export default async function MethodologyPage() {
  const world = getWorld();
  const index = getModelIndex();
  const now = Date.now();
  const live = liveStats(world, now);
  const year = live.year;

  let authed = false;
  try {
    authed = !!(await getSessionUser());
  } catch {
    authed = false;
  }

  const minuteMargin = timingUncertainty(world, "total", year, 60);
  const dayMargin = timingUncertainty(world, "total", year, 86_400);
  const birthsPerSecond = live.birthsPerSecond;
  const deathsPerSecond = live.deathsPerSecond;
  const countryCount = index.locations.filter((l) => l.id !== index.worldId).length;
  const builtOn = new Date(index.builtAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <>
      <SiteHeader authed={authed} />
      <main className="relative overflow-hidden pb-24 pt-[72px]">
        {/* Ambient */}
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]">
          <div className="absolute left-1/2 top-[-180px] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(243,186,99,0.16),transparent)] blur-2xl" />
          <div className="absolute right-[8%] top-[120px] h-[320px] w-[320px] rounded-full bg-[radial-gradient(closest-side,rgba(99,230,195,0.1),transparent)] blur-2xl" />
        </div>

        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {/* Hero */}
          <header className="grid gap-10 pb-14 pt-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:items-end lg:pt-20">
            <div>
              <p className="eyebrow flex items-center gap-2">
                <BookOpen size={13} className="text-gold" /> Methodology
              </p>
              <h1 className="mt-4 max-w-3xl font-display text-[2.9rem] leading-[0.98] tracking-[-0.025em] text-cream sm:text-[4.2rem]">
                How we count your place in <em className="italic text-gradient-gold">the story of us.</em>
              </h1>
              <p className="mt-6 max-w-2xl text-[1.04rem] leading-relaxed text-fog">
                Life Index answers one question: <Em>of all the people alive right now, how many were born before
                you?</Em> Everything on this page is the long, honest version of that sentence — the definition, the
                formula, the data, and every place where the answer is an estimate rather than a fact.
              </p>
              <div className="mt-7 flex flex-wrap gap-2">
                <span className="chip">
                  <Database size={12} className="text-gold" /> UN WPP 2024 · medium variant
                </span>
                <span className="chip">
                  <Globe size={12} className="text-sky" /> {countryCount} countries &amp; areas + World
                </span>
                <span className="chip">
                  <Clock size={12} className="text-mint" /> 1950–2100 · {AGE_BUCKETS} age buckets
                </span>
              </div>
            </div>

            {/* At a glance */}
            <aside className="card relative overflow-hidden p-6">
              <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.16),transparent_65%)]" />
              <p className="eyebrow relative">Model at a glance</p>
              <dl className="relative mt-4 space-y-3 text-[0.86rem]">
                {[
                  ["Model version", index.version],
                  ["Built", builtOn],
                  ["History used", `${world.startYear}–2100`],
                  ["Locations", `${index.locations.length} (incl. World)`],
                  ["Age resolution", "single years, 0–100+"],
                  ["Annual births", formatInt(world.births[year - world.startYear])],
                  ["Annual deaths", formatInt(world.deaths[year - world.startYear])],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-2.5">
                    <dt className="text-fog">{k}</dt>
                    <dd className="text-right font-semibold text-cream">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="relative mt-4 flex items-start gap-2 text-[0.74rem] leading-relaxed text-fog-dim">
                <Info size={13} className="mt-0.5 shrink-0" />
                Ranks are statistical estimates. They are not civil-registry records and should not be used for legal,
                medical or financial decisions.
              </p>
            </aside>
          </header>

          {/* Body */}
          <div className="grid gap-10 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)] lg:gap-16">
            {/* TOC */}
            <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
              <p className="eyebrow">On this page</p>
              <ol className="mt-4 space-y-1.5 border-l border-white/10 pl-4 text-[0.88rem]">
                {TOC.map((t, i) => (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      className="group flex items-baseline gap-2.5 py-1 text-fog transition-colors hover:text-cream"
                    >
                      <span className="num text-[0.7rem] text-fog-dim group-hover:text-gold">0{i + 1}</span>
                      {t.label}
                    </a>
                  </li>
                ))}
              </ol>
              <Link
                href={authed ? "/app" : "/#quick"}
                className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/[0.06] px-4 py-2 text-[0.8rem] font-bold text-gold-soft transition-colors hover:bg-gold/[0.12]"
              >
                {authed ? "Open my dashboard" : "See my place"} <ArrowRight size={14} />
              </Link>
            </nav>

            {/* Sections */}
            <div className="min-w-0 space-y-14">
              {/* 01 — RANK */}
              <Section
                id="rank"
                eyebrow="01 · Definition"
                title={
                  <>
                    What &ldquo;rank&rdquo; <em className="italic text-gradient-gold">means here</em>
                  </>
                }
              >
                <p>
                  Your <Em>seniority rank</Em> is the number of people alive at this instant who were born strictly
                  before you, plus one. The oldest living person is <Em>#1</Em>. It is the simplest possible measure of
                  where you stand in time: how many humans walking the Earth right now have been here longer than you.
                </p>
                <Formula note="b is your birth instant (UTC); t is right now; P(t) is the living population at t.">
                  rank(t) = 1 + # &#123; people alive at t whose birth instant &lt; b &#125;
                </Formula>
                <p>
                  We also show the mirror image. Your <Em>youth rank</Em> counts how many people alive now were born
                  after you, plus one — <Em>#1</Em> is the youngest person alive. Because nobody can be born both
                  before and after you, the two counts partition everyone else:
                </p>
                <Formula>older(t) + younger(t) = P(t) − 1</Formula>
                <p>
                  The percentage beside your rank is your <Em>older share</Em>: older ÷ (population − 1). Saying
                  &ldquo;63% of people alive are older than you&rdquo; and &ldquo;your seniority rank is about 5.2
                  billion&rdquo; are two ways of stating the same estimate, and the dashboard always shows both so you
                  can read it either way.
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      title: "It only moves one way",
                      body: "People born before you can only leave the population. So the count of people older than you never rises — on a quiet day it falls by the number of older people who die.",
                    },
                    {
                      title: "Daily climb",
                      body: "That expected fall — deaths per day among people older than you — is what we call your daily climb. It is why a young person passes thousands of people every single day without doing anything.",
                    },
                    {
                      title: "Three comparison lenses",
                      body: "World and your country of birth, each shown for everyone, women only or men only. Your profile picks which lens leads the dashboard; all three are always computed.",
                    },
                  ].map((c) => (
                    <div key={c.title} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                      <p className="text-[0.86rem] font-bold text-cream">{c.title}</p>
                      <p className="mt-1.5 text-[0.82rem] leading-relaxed text-fog">{c.body}</p>
                    </div>
                  ))}
                </div>
                <p>
                  At the exact moment you were born there was a natural starting point: everyone else alive then was
                  older than you. Our model keeps that point fixed as a <Em>knot</Em> — at your birth instant the count
                  of people older than you equals the living population minus one — and evolves forward from there.
                </p>
              </Section>

              {/* 02 — PRECISION */}
              <Section
                id="precision"
                eyebrow="02 · Time"
                title={
                  <>
                    Birth minutes, uncertainty, <em className="italic text-gradient-gold">and the clock</em>
                  </>
                }
              >
                <p>
                  Two different things get mixed up in every &ldquo;exact age&rdquo; calculator: when you were born in
                  the record, and how precisely we know the instant. We treat them separately and show both.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                    <p className="text-[0.86rem] font-bold text-cream">Minute recorded</p>
                    <p className="mt-1.5 text-[0.84rem] leading-relaxed text-fog">
                      The best any civil or hospital record offers. We know your birth instant to a 60-second window,
                      which is <Em>±30 seconds</Em> around the minute you gave. The order of births inside the minute
                      is unknown.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                    <p className="text-[0.86rem] font-bold text-cream">Time unknown</p>
                    <p className="mt-1.5 text-[0.84rem] leading-relaxed text-fog">
                      We place you at 00:00 in your birthplace&apos;s time zone — the start of your birth day — with a
                      24-hour window, which is <Em>±12 hours</Em>. Your true instant could be anywhere inside that day,
                      so the rank carries a much wider margin.
                    </p>
                  </div>
                </div>
                <p>
                  Why does not knowing the second move your rank at all? Because other babies are being born in the
                  same window, and each one born before you is one more person older than you. If the birth instant is
                  uniformly spread across a window of <Em>W</Em> seconds, the number of babies born in that window is{" "}
                  <Em>W × births-per-second</Em>, and the central 95% interval spans 95% of it. The half-width we
                  publish is therefore:
                </p>
                <Formula note="births-per-second is the annual number of births in your birth-year cohort — for the chosen population and sex — divided by the number of seconds in that year.">
                  timing margin (95%) = 0.475 × births-per-second × W
                </Formula>
                <div className="overflow-hidden rounded-2xl border border-white/[0.08]">
                  <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-white/[0.07] bg-white/[0.03] px-5 py-3 text-[0.74rem] font-bold uppercase tracking-[0.12em] text-fog-dim">
                    <span>World · {year} cohort</span>
                    <span>95% rank margin</span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    <div className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5">
                      <div>
                        <p className="text-[0.9rem] font-semibold text-cream">Minute recorded</p>
                        <p className="mt-0.5 text-[0.78rem] text-fog">
                          W = 60 s · {birthsPerSecond.toFixed(2)} births/s worldwide
                        </p>
                      </div>
                      <p className="num text-[1.2rem] font-semibold text-gold-soft">±{formatInt(minuteMargin)}</p>
                    </div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5">
                      <div>
                        <p className="text-[0.9rem] font-semibold text-cream">Time unknown</p>
                        <p className="mt-0.5 text-[0.78rem] text-fog">W = 86,400 s · a full birth day</p>
                      </div>
                      <p className="num text-[1.2rem] font-semibold text-gold-soft">±{formatInt(dayMargin)}</p>
                    </div>
                  </div>
                </div>
                <p>
                  For comparison, births worldwide run at about{" "}
                  <Em>{birthsPerSecond.toFixed(2)} per second</Em> and deaths at about{" "}
                  <Em>{deathsPerSecond.toFixed(2)} per second</Em> in {year}. That gap — roughly 2.2 more births than
                  deaths every second — is why the human population keeps growing even while your personal climb never
                  stops.
                </p>
                <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] p-5">
                  <p className="flex items-center gap-2 text-[0.9rem] font-bold text-cream">
                    <Clock size={16} className="text-gold" /> The nanosecond age clock
                  </p>
                  <p className="mt-2 text-[0.88rem] leading-relaxed text-fog">
                    The dashboard counts your elapsed time to nine decimal places of a second. That arithmetic is
                    exact given a birth instant and a clock. To keep the clock honest, the browser measures its offset
                    from our server using a small NTP-style exchange (several round trips, keeping the lowest-latency
                    sample) and displays the estimated accuracy — half the round-trip time, typically a few
                    milliseconds. The displayed nanosecond digits are a delightfully true property of continuous time,
                    not a claim that anyone recorded your birth to the nanosecond. The precision badge sits right
                    beside the clock for that reason.
                  </p>
                </div>
                <p>
                  Timing margin is <Em>not</Em> the whole uncertainty. The UN&apos;s own estimates of population size
                  and age structure carry sampling, registration and projection error, and our model makes structural
                  simplifications (next section). Those are additional to the timing margin and are deliberately not
                  folded into the single number, because they differ by country, cohort and year and cannot be
                  summarised honestly as one figure.
                </p>
              </Section>

              {/* 03 — MODEL */}
              <Section
                id="model"
                eyebrow="03 · Engine"
                title={
                  <>
                    From UN tables to <em className="italic text-gradient-gold">your rank</em>
                  </>
                }
              >
                <p>
                  The engine is pure arithmetic over the UN World Population Prospects 2024 tables, with no black-box
                  fitting. For each of {countryCount} countries and areas, plus the World, it loads five annual series
                  for 1950–2100: January&nbsp;1 population, July&nbsp;1 population, births, deaths, and population by
                  single year of age and sex on each July&nbsp;1 (ages 0–99 plus an open 100+ bucket).
                </p>

                <ol className="space-y-4">
                  {[
                    {
                      n: "1",
                      title: "Population at any instant",
                      body: (
                        <>
                          Between two January&nbsp;1 stocks the total population is interpolated with the year&apos;s
                          own births minus deaths. The result reproduces WPP&apos;s July&nbsp;1 total to within
                          rounding, so totals and age structures always agree.
                        </>
                      ),
                    },
                    {
                      n: "2",
                      title: "Age at each July 1 anchor",
                      body: (
                        <>
                          At each 1 July anchor <Em>R</Em> we compute your exact age{" "}
                          <span className="num text-cream">a = (R − b) ÷ 365.2425 days</span>. We use the mean
                          Gregorian year length rather than rounding to whole years, so the calendar&apos;s leaps and
                          century rules do not accumulate drift.
                        </>
                      ),
                    },
                    {
                      n: "3",
                      title: "Counting who is older at an anchor",
                      body: (
                        <>
                          Every living person in a single-year age bucket older than yours was necessarily born before
                          you. Inside your own bucket — age <Em>k + f</Em>, with <Em>f</Em> the fractional part — WPP
                          does not say where people sit, so we split them uniformly: a fraction <Em>1 − f</Em> of that
                          bucket is older than you and <Em>f</Em> is younger. Anchors before your birth simply count
                          everyone alive as older.
                        </>
                      ),
                    },
                    {
                      n: "4",
                      title: "Between anchors",
                      body: (
                        <>
                          For any instant between two July&nbsp;1 anchors the count of people older than you is
                          interpolated linearly. When your birth instant itself falls inside the current interval we
                          pin an exact knot there — at <Em>t = b</Em>, older(b) = population(b) − 1 — and interpolate
                          from the knot to the next anchor, so &ldquo;everyone living was older&rdquo; holds exactly at
                          birth.
                        </>
                      ),
                    },
                    {
                      n: "5",
                      title: "The oldest old",
                      body: (
                        <>
                          WPP publishes 100+ as a single open-ended bucket. We spread it uniformly over ages
                          100&ndash;110: at age 100 every person in the bucket is older than you; at 110 none is. Beyond
                          110 we count no one as older. This affects only the very oldest people alive and only by the
                          small number of survivors involved.
                        </>
                      ),
                    },
                    {
                      n: "6",
                      title: "Your rank, everywhere in the product",
                      body: (
                        <>
                          Today&apos;s rank uses the steps above. The rank-through-life chart evaluates the same
                          function at each birthday (monthly for infants, thinned for the very old) starting in 1950,
                          because the single-age series begins there. The explore landscape evaluates it for every day
                          of a chosen year; the what-if studio recomputes everything for imagined birth details while
                          keeping today&apos;s population fixed.
                        </>
                      ),
                    },
                  ].map((step) => (
                    <li key={step.n} className="flex gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                      <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/[0.08] text-[0.86rem] font-bold text-gold">
                        {step.n}
                      </span>
                      <div>
                        <p className="text-[0.94rem] font-bold text-cream">{step.title}</p>
                        <p className="mt-1 text-[0.88rem] leading-relaxed text-fog">{step.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <p>
                  A useful sanity check: at the moment of birth your older count equals everyone else alive, and it
                  only decreases from there. The engine enforces that monotonicity, so the rank-through-life curve can
                  plateau but never rise.
                </p>
              </Section>

              {/* 04 — DATA */}
              <Section
                id="data"
                eyebrow="04 · Sources"
                title={
                  <>
                    The data, its vintage, <em className="italic text-gradient-gold">and its provenance</em>
                  </>
                }
              >
                <div className="overflow-hidden rounded-2xl border border-white/[0.08]">
                  {[
                    {
                      k: "Population & vital statistics",
                      v: "UN World Population Prospects 2024, Online Edition — medium variant. Annual indicators and single-age population by sex, 1950–2100, converted from thousands to whole persons.",
                    },
                    {
                      k: "Publisher",
                      v: "United Nations, Department of Economic and Social Affairs, Population Division. Released 11 July 2024 under CC BY 3.0 IGO.",
                    },
                    {
                      k: "Geographies",
                      v: `${countryCount} countries and areas plus the World aggregate. Country names and ISO codes follow the WPP location list; territories with separate WPP series are included when the UN reports them.`,
                    },
                    {
                      k: "Live counters",
                      v: `Global births and deaths are model estimates, not a feed: the year's WPP totals are spread uniformly across the year (${formatInt(world.births[year - world.startYear])} births and ${formatInt(world.deaths[year - world.startYear])} deaths in ${year}).`,
                    },
                    {
                      k: "Time zones",
                      v: "IANA time zone rules through the browser's built-in Intl database, including historical daylight-saving transitions for every zone offered.",
                    },
                    {
                      k: "Model build",
                      v: `${index.version}, built ${builtOn} by scripts/build_model.py from the official WPP CSV files; input file checksums are recorded in the build manifest.`,
                    },
                  ].map((row) => (
                    <div key={row.k} className="grid gap-1 border-b border-white/[0.06] px-5 py-4 last:border-b-0 sm:grid-cols-[180px_1fr] sm:gap-5">
                      <p className="text-[0.78rem] font-bold uppercase tracking-[0.1em] text-fog-dim">{row.k}</p>
                      <p className="text-[0.88rem] leading-relaxed text-fog">{row.v}</p>
                    </div>
                  ))}
                </div>
                <p>
                  There is no official real-time global register of births and deaths — no authority publishes one.
                  Any site showing a ticking world counter is projecting annual estimates; ours is transparent about
                  which ones. The WPP medium variant is the UN&apos;s central projection: it assumes continuation of
                  recent fertility, mortality and migration trends. Its 2026 revision was postponed to 2027, so the
                  2024 edition is the current reference.
                </p>
              </Section>

              {/* 05 — LIMITATIONS */}
              <Section
                id="limitations"
                eyebrow="05 · Honesty"
                title={
                  <>
                    What this model <em className="italic text-gradient-gold">does not know</em>
                  </>
                }
              >
                <p>
                  We would rather you trust the number because you understand its edges than because we hid them. The
                  main limitations, in plain language:
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: Database,
                      title: "UN estimates are estimates",
                      body: "For many countries, age structures rely on censuses, surveys and models rather than complete civil registration. Uncertainty is largest in places and cohorts with weaker data, and grows with projection distance from the present.",
                    },
                    {
                      icon: Users,
                      title: "Uniform splitting inside buckets",
                      body: "WPP gives one-year age buckets, not exact birth instants. Spreading a bucket uniformly is reasonable but not exact — within a single year of age, births are not perfectly evenly spaced.",
                    },
                    {
                      icon: Clock,
                      title: "Linear between 1 July anchors",
                      body: "Between anchors we interpolate linearly. This matches the annual structure but cannot capture within-year seasonality of births, deaths or migration.",
                    },
                    {
                      icon: Info,
                      title: "Birth seasonality is ignored",
                      body: "We also treat births as uniform inside a time window and inside a calendar day. Real births cluster by hour and season; this is a second-order effect on the rank margin.",
                    },
                    {
                      icon: Globe,
                      title: "Two-sex model, fixed borders",
                      body: "WPP reports male and female only; \"Everyone\" combines them. The model uses present-day country definitions and does not attempt to reconstruct historical borders or migration biographies.",
                    },
                    {
                      icon: BookOpen,
                      title: "History starts in 1950",
                      body: `Single-age data begin in ${world.startYear}. For anyone born earlier, today's rank is still computed in full, but the since-birth summary and rank-through-life chart start in 1950 instead of at birth.`,
                    },
                    {
                      icon: Shield,
                      title: "What-ifs are not alternate histories",
                      body: "The what-if studio changes only the birth details against today's fixed population. It does not simulate a different life, country of residence, or the demographic consequences of different history.",
                    },
                    {
                      icon: Info,
                      title: "Discoveries are estimates with a wink",
                      body: "The dynamic findings on your dashboard and in saved moments are computed from the same single-age model. Comparisons such as \u201cyour birth-year club\u201d, country-size matches and centenarian counts are close approximations — each card carries a footnote saying exactly what it compares. Illustrative figures such as the ride around the Sun and heartbeats are labelled as such.",
                    },
                    {
                      icon: Info,
                      title: "Not an official record",
                      body: "Ranks are statistical estimates derived from public UN data. They are not certified civil-registry extracts and are not intended for legal, medical, financial or official use.",
                    },
                  ].map((lim) => {
                    const Icon = lim.icon;
                    return (
                      <div key={lim.title} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                        <p className="flex items-center gap-2 text-[0.88rem] font-bold text-cream">
                          <Icon size={15} className="shrink-0 text-gold-soft" /> {lim.title}
                        </p>
                        <p className="mt-1.5 text-[0.83rem] leading-relaxed text-fog">{lim.body}</p>
                      </div>
                    );
                  })}
                </div>
                <p className="flex items-start gap-2.5 rounded-2xl border border-gold/20 bg-gold/[0.05] px-5 py-4 text-[0.86rem] leading-relaxed text-fog">
                  <Info size={16} className="mt-0.5 shrink-0 text-gold" />
                  <span>
                    <Em>A note on the &ldquo;nanosecond.&rdquo;</Em> The clock ticks in real time, but your birth instant
                    cannot be known better than the minute. We show the fine clock because it is delightful and true;
                    we never pretend the record is finer than it is.
                  </span>
                </p>
              </Section>

              {/* 06 — PRIVACY */}
              <Section
                id="privacy"
                eyebrow="06 · Your data"
                title={
                  <>
                    What we store, <em className="italic text-gradient-gold">and what we never do</em>
                  </>
                }
              >
                <p>
                  Life Index needs very little from you. A first look works with no account at all. If you create one,
                  this is the complete list of what is kept in the app&apos;s local SQLite database:
                </p>
                <div className="overflow-hidden rounded-2xl border border-white/[0.08]">
                  {[
                    ["Account", "Email address, display name, creation time, and a bcrypt hash of your password — never the password itself."],
                    ["Birth details", "Birth date, birth time if you gave one, time zone at birth, country of birth, and the comparison group (everyone, women or men)."],
                    ["Tracked snapshots", "One entry per local day you visit while signed in: the day, your world seniority rank, older and younger counts, and world population."],
                    ["Saved moments", "Named snapshots you bookmark for particular past dates: the occasion, optional note, local date and time, a reference ID (like LM-7K2F-9QXA), and a frozen full dossier as of that moment — all six rank variants, world flows, since-birth totals, climb chart, age pyramid, life in numbers and discoveries."],
                    ["Sessions", "A random session token stored in an httpOnly, sameSite=lax cookie. Only a SHA-256 hash of the token is kept server-side; it expires after 30 days."],
                  ].map(([k, v]) => (
                    <div key={k} className="grid gap-1 border-b border-white/[0.06] px-5 py-4 last:border-b-0 sm:grid-cols-[180px_1fr] sm:gap-5">
                      <p className="text-[0.78rem] font-bold uppercase tracking-[0.1em] text-fog-dim">{k}</p>
                      <p className="text-[0.88rem] leading-relaxed text-fog">{v}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="chip">
                    <Lock size={12} className="text-mint" /> No third-party analytics
                  </span>
                  <span className="chip">
                    <Lock size={12} className="text-mint" /> No ad trackers or pixels
                  </span>
                  <span className="chip">
                    <Lock size={12} className="text-mint" /> No data sales
                  </span>
                  <span className="chip">
                    <Lock size={12} className="text-mint" /> No external fonts or scripts at runtime
                  </span>
                </div>
                <p>
                  What-if scenarios are computed per request and never stored. Your birth details are never shown to
                  anyone else. From the account page you can change or remove any birth detail, download everything as
                  a single JSON file, or delete your account — which removes your profile, snapshots, saved moments and
                  sessions immediately and irreversibly. Changing your birth details restarts your tracked snapshot
                  history from that day and clears saved moments, because earlier snapshots were computed for different
                  details and comparing them would be misleading.
                </p>
                <div className="flex items-start gap-2.5 rounded-2xl border border-mint/20 bg-mint/[0.05] px-5 py-4 text-[0.86rem] leading-relaxed text-fog">
                  <Shield size={16} className="mt-0.5 shrink-0 text-mint" />
                  <span>
                    <Em>No account needed for a first look.</Em> Estimates are honestly labelled, built on public UN
                    data, and your data stays exportable and deletable at all times.
                  </span>
                </div>
              </Section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
