import Reveal from "../Reveal";
import { ArrowRight, ArrowUpRight, Database, Globe, Lock } from "../Icons";

const SOURCES = [
  {
    icon: Globe,
    tag: "Demography",
    title: "UN World Population Prospects 2024",
    body: "Annual births, deaths and 1 January population for 237 countries and areas plus the World, 1950–2100. Population by single year of age (0–100+) on 1 July, by sex, for the same range. Medium variant, converted to whole persons.",
    meta: "UN DESA, Population Division · released 11 July 2024 · CC BY 3.0 IGO",
    href: "https://population.un.org/wpp/",
    linkLabel: "population.un.org/wpp",
  },
  {
    icon: Lock,
    tag: "Time",
    title: "IANA time zone database",
    body: "Every birth date and minute is pinned to an exact UTC instant with the historical offset and daylight-saving rules that applied at your birthplace on that day — not today's offset.",
    meta: "Shipped inside your browser and our server runtime via Intl / ICU",
    href: "https://www.iana.org/time-zones",
    linkLabel: "iana.org/time-zones",
  },
  {
    icon: Database,
    tag: "Your data",
    title: "One local SQLite file. Nothing else.",
    body: "Your account, birth details, daily rank snapshots and bookmarked moments live in a single SQLite database on the app server. No third-party analytics, no ad trackers, no data sales. Passwords are hashed with bcrypt and sessions use httpOnly cookies.",
    meta: "better-sqlite3 (WAL) · bcrypt · httpOnly sessions · JSON export & one-click delete",
    href: "/methodology#privacy",
    linkLabel: "How we handle your data",
  },
];

export default function DataSection() {
  return (
    <section id="data" className="relative scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">What powers the numbers</p>
          <h2 className="mt-4 font-display text-[2.6rem] leading-[1.02] tracking-[-0.02em] text-cream sm:text-[3.6rem]">
            The best data there is. <em className="italic text-gradient-mint">And what it can&apos;t do.</em>
          </h2>
          <p className="mt-5 max-w-2xl text-[1.02rem] leading-relaxed text-fog">
            We looked hard for a live global feed of births and deaths. It doesn&apos;t exist. Here is what does — and
            why we build on it transparently instead of inventing a real-time oracle.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {SOURCES.map((s, i) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.title} delay={i * 100}>
                <article className="card flex h-full flex-col p-7">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-gold-soft">
                      <Icon size={20} />
                    </span>
                    <span className="eyebrow !tracking-[0.18em]">{s.tag}</span>
                  </div>
                  <h3 className="mt-6 text-[1.1rem] font-bold tracking-tight text-cream">{s.title}</h3>
                  <p className="mt-3 flex-1 text-[0.9rem] leading-relaxed text-fog">{s.body}</p>
                  <p className="mt-5 border-t border-white/[0.07] pt-4 text-[0.76rem] leading-relaxed text-fog-dim">{s.meta}</p>
                  <a
                    href={s.href}
                    target={s.href.startsWith("http") ? "_blank" : undefined}
                    rel={s.href.startsWith("http") ? "noreferrer" : undefined}
                    className="mt-3 inline-flex items-center gap-1.5 text-[0.82rem] font-bold text-gold-soft transition-colors hover:text-gold"
                  >
                    {s.linkLabel} {s.href.startsWith("http") ? <ArrowUpRight size={14} /> : <ArrowRight size={14} />}
                  </a>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={120}>
          <div className="card relative mt-6 overflow-hidden p-7 sm:p-9">
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.12),transparent_65%)]" />
            <div className="relative grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
              <div>
                <p className="eyebrow">Why &ldquo;live&rdquo; means projected</p>
                <h3 className="mt-3 font-display text-[2rem] leading-[1.05] text-cream sm:text-[2.5rem]">
                  No public register counts every birth and death <em className="italic text-gradient-gold">in real time.</em>
                </h3>
                <p className="mt-4 text-[0.94rem] leading-relaxed text-fog">
                  Civil registration is complete in only a minority of countries, and even rich ones publish deaths
                  with weeks or months of lag. Weekly mortality series — HMD&apos;s Short-Term Mortality Fluctuations,
                  Eurostat, the CDC, the World Mortality Dataset — are brave, partial windows, not a planet-wide
                  heartbeat. Using them to pose as a live global counter would add noise and bias, not accuracy.
                </p>
                <p className="mt-3 text-[0.94rem] leading-relaxed text-fog">
                  So our &ldquo;live&rdquo; counters spread each UN annual flow smoothly across its year: about{" "}
                  <span className="font-semibold text-cream">4.20 births</span> and{" "}
                  <span className="font-semibold text-cream">2.02 deaths</span> every second for 2026. It is a
                  daylight-smooth projection anchored to the best annual estimates — accurate to the season, not the
                  second, and we say so.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { k: "4.20 / s", v: "Births in 2026", d: "≈ 363,000 a day · 132.5M a year" },
                  { k: "2.02 / s", v: "Deaths in 2026", d: "≈ 174,300 a day · 63.6M a year" },
                  { k: "+2.18 / s", v: "Net growth", d: "≈ +68.9M a year worldwide" },
                  { k: "101 × 2", v: "Age-structure detail", d: "single-year age buckets (0–100+), male & female, for 238 locations" },
                ].map((box) => (
                  <div key={box.v} className="rounded-2xl border border-white/[0.07] bg-black/25 p-5">
                    <p className="num text-[1.55rem] font-semibold text-gradient-gold">{box.k}</p>
                    <p className="mt-2 text-[0.86rem] font-bold text-cream">{box.v}</p>
                    <p className="mt-1 text-[0.76rem] leading-relaxed text-fog-dim">{box.d}</p>
                  </div>
                ))}
                <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-5 sm:col-span-2">
                  <p className="text-[0.8rem] leading-relaxed text-fog">
                    <span className="font-bold text-cream">Model vintage:</span> WPP 2024 medium variant. The 2026
                    revision was postponed to 11 July 2027; a January 2026 interim update corrected Togo only. All
                    figures here are the 2024 revision, so they are internally consistent.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
