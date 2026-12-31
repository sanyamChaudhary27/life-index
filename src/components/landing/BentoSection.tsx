import Reveal from "../Reveal";
import { Compass, Shield, Users } from "../Icons";
import { RankSplitBar } from "./QuickRankForm";

const SAMPLE_LINE =
  "M0,142 C 55,139 92,128 138,112 C 190,94 224,82 262,62 C 304,40 344,30 400,16";

function MiniPreviewTag() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[0.64rem] font-bold uppercase tracking-[0.16em] text-fog-dim">
      Illustrative preview
    </span>
  );
}

export default function BentoSection() {
  return (
    <section className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">Your dashboard</p>
          <h2 className="mt-4 font-display text-[2.6rem] leading-[1.02] tracking-[-0.02em] text-cream sm:text-[3.6rem]">
            Not a calculator. A <em className="italic text-gradient-mint">lens</em> on your life in time.
          </h2>
          <p className="mt-5 max-w-2xl text-[1.02rem] leading-relaxed text-fog">
            Every account unlocks a living dashboard: your rank as it climbs, your age to the smallest unit a clock can
            count, the world as it was on the day you arrived, and the generations you are passing right now.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-4 lg:grid-cols-12">
          {/* 1. Live rank */}
          <Reveal className="lg:col-span-7">
            <article className="card relative h-full overflow-hidden p-6 sm:p-8">
              <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.16),transparent_65%)]" />
              <div className="relative flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Seniority rank · living world</p>
                  <p className="num mt-3 text-[2.3rem] font-semibold leading-none text-cream sm:text-[3.2rem]">
                    <span className="text-gold">#</span>4,871,234,567
                  </p>
                  <p className="mt-3 max-w-sm text-[0.9rem] leading-relaxed text-fog">
                    people alive right now came before you. The oldest living person is #1.
                  </p>
                </div>
                <MiniPreviewTag />
              </div>

              <div className="relative mt-6">
                <RankSplitBar olderShare={0.587} youngerShare={0.413} height="h-3" />
                <div className="mt-2.5 flex items-center justify-between text-[0.76rem] text-fog">
                  <span><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-gold" />Older · 4.87B</span>
                  <span>Younger · 3.43B<span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-mint" /></span>
                </div>
              </div>

              <div className="relative mt-6 flex flex-wrap gap-2">
                {["World · everyone", "World · women", "India · everyone", "India · men"].map((label, i) => (
                  <span
                    key={label}
                    className={`rounded-full px-3.5 py-1.5 text-[0.78rem] font-bold ${
                      i === 0
                        ? "bg-gradient-to-br from-gold-soft to-gold text-[#1b1305]"
                        : "border border-white/10 bg-white/[0.03] text-fog"
                    }`}
                  >
                    {label}
                  </span>
                ))}
              </div>

              <p className="relative mt-6 max-w-lg text-[0.92rem] leading-relaxed text-fog">
                Switch between the whole world, your country, and men or women. Each view ticks live: every day, about{" "}
                <span className="font-semibold text-gold-soft">135,000</span> people older than you are expected to
                pass away, nudging your place upward.
              </p>
            </article>
          </Reveal>

          {/* 2. Rank journey */}
          <Reveal className="lg:col-span-5" delay={90}>
            <article className="card relative flex h-full flex-col overflow-hidden p-6 sm:p-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Your rank through life</p>
                  <h3 className="mt-2 text-[1.1rem] font-bold text-cream">A one-way climb</h3>
                </div>
                <MiniPreviewTag />
              </div>

              <div className="relative mt-6 flex-1">
                <svg viewBox="0 0 400 170" className="h-44 w-full" role="img" aria-label="Illustrative line showing seniority rank improving from birth to today">
                  <defs>
                    <linearGradient id="bento-line" x1="0" y1="0" x2="1" y2="0">
                      <stop stopColor="#63E6C3" />
                      <stop offset="0.55" stopColor="#F3BA63" />
                      <stop offset="1" stopColor="#FFE2B0" />
                    </linearGradient>
                    <linearGradient id="bento-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop stopColor="#F3BA63" stopOpacity="0.22" />
                      <stop offset="1" stopColor="#F3BA63" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[30, 70, 110, 150].map((y) => (
                    <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="2 5" />
                  ))}
                  <path d={`${SAMPLE_LINE} L400,170 L0,170 Z`} fill="url(#bento-fill)" />
                  <path d={SAMPLE_LINE} fill="none" stroke="url(#bento-line)" strokeWidth="2.6" strokeLinecap="round" />
                  <circle cx="0" cy="142" r="4" fill="#63E6C3" />
                  <circle cx="400" cy="16" r="5.5" fill="#FFE2B0" />
                  <circle cx="400" cy="16" r="11" fill="none" stroke="#F3BA63" strokeOpacity="0.4" />
                </svg>
                <div className="flex items-center justify-between text-[0.74rem] text-fog">
                  <span>
                    <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-mint" />
                    Born · #5.70B
                  </span>
                  <span>
                    Today · #4.87B
                    <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-gold-soft" />
                  </span>
                </div>
              </div>

              <p className="mt-5 text-[0.9rem] leading-relaxed text-fog">
                On the day you were born, everyone alive was older than you. Every year since, your line has climbed
                as older generations passed — roughly{" "}
                <span className="font-semibold text-cream">830 million places</span> in this example.
              </p>
            </article>
          </Reveal>

          {/* 3. Age clock */}
          <Reveal className="lg:col-span-4" delay={0}>
            <article className="card relative h-full overflow-hidden p-6 sm:p-7">
              <p className="eyebrow">Your age, precisely</p>
              <p className="mt-4 font-display text-[2.6rem] leading-none text-cream">
                31<span className="ml-1 text-lg text-fog">years</span> 230<span className="ml-1 text-lg text-fog">days</span>
              </p>
              <p className="num mt-3 text-[1.18rem] text-gradient-gold sm:text-[1.3rem]">14:37:22.483920117</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="chip"><ClockDot /> ±30 s birth precision</span>
                <span className="chip"><Shield size={12} className="text-mint" /> clock server-synced</span>
              </div>
              <p className="mt-5 text-[0.9rem] leading-relaxed text-fog">
                A living clock counts every hour, minute, second and nanosecond since your birth instant — while a
                plain badge tells you how precise that instant can truly be.
              </p>
            </article>
          </Reveal>

          {/* 4. Humanity by age */}
          <Reveal className="lg:col-span-4" delay={90}>
            <article className="card relative flex h-full flex-col overflow-hidden p-6 sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Humanity by age</p>
                  <h3 className="mt-2 text-[1.1rem] font-bold text-cream">The shape of 8.3 billion</h3>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gold-soft">
                  <Users size={19} />
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {[
                  { label: "0–14", men: 51, women: 49, width: 100 },
                  { label: "15–29", men: 51, women: 49, width: 91 },
                  { label: "30–44", men: 50, women: 50, width: 84 },
                  { label: "45–59", men: 50, women: 50, width: 63 },
                  { label: "60–74", men: 48, women: 52, width: 45 },
                  { label: "75+", men: 42, women: 58, width: 19 },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-3">
                    <span className="w-12 shrink-0 font-mono text-[0.7rem] text-fog-dim">{row.label}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                      <div className="flex h-full overflow-hidden rounded-full" style={{ width: `${row.width}%` }}>
                        <div className="h-full bg-sky/85" style={{ width: `${row.men}%` }} />
                        <div className="h-full bg-rose/85" style={{ width: `${row.women}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between text-[0.7rem] text-fog-dim">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-sky" /> Men</span>
                <span className="inline-flex items-center gap-1.5">Women <span className="h-2 w-2 rounded-sm bg-rose" /></span>
              </div>

              <p className="mt-5 text-[0.9rem] leading-relaxed text-fog">
                Every year the UN tells us how many people of each single year of age are alive. Your dashboard draws
                all 101 age buckets for men and women — and lights up the five-year band you belong to.
              </p>
              <div className="mt-4">
                <MiniPreviewTag />
              </div>
            </article>
          </Reveal>

          {/* 5. Since you arrived */}
          <Reveal className="lg:col-span-4" delay={180}>
            <article className="card relative h-full overflow-hidden p-6 sm:p-7">
              <p className="eyebrow">Since you arrived</p>
              <p className="num mt-4 text-[2.3rem] font-semibold leading-none text-cream">1.42B</p>
              <p className="mt-2 text-[0.9rem] text-fog">babies have been born around the world since the day you were born.</p>

              <div className="mt-6 space-y-3.5">
                <div>
                  <div className="flex justify-between text-[0.78rem] text-fog"><span>World population on your birth day</span><span className="num text-cream">5.70B</span></div>
                  <div className="mt-1.5 h-2 rounded-full bg-mint/70" style={{ width: "69%" }} />
                </div>
                <div>
                  <div className="flex justify-between text-[0.78rem] text-fog"><span>World population today</span><span className="num text-cream">8.30B</span></div>
                  <div className="mt-1.5 h-2 rounded-full bg-gradient-to-r from-gold to-gold-soft" style={{ width: "100%" }} />
                </div>
              </div>

              <p className="mt-5 text-[0.9rem] leading-relaxed text-fog">
                The world you joined had 2.6 billion fewer people. Watch the births, deaths and net growth since your
                arrival tick in your dashboard&apos;s <span className="text-cream">Since you arrived</span> card.
              </p>
            </article>
          </Reveal>

          {/* 6. What-if studio */}
          <Reveal className="lg:col-span-12" delay={60}>
            <article className="card relative overflow-hidden p-6 sm:p-8">
              <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(99,230,195,0.13),transparent_65%)]" />
              <div className="relative grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="eyebrow">The what-if studio</p>
                    <MiniPreviewTag />
                  </div>
                  <h3 className="mt-3 font-display text-[2rem] leading-[1.05] text-cream sm:text-[2.4rem]">
                    What if you had been born <em className="italic text-gradient-gold">five years later?</em>
                  </h3>
                  <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-fog">
                    Move your birth date, minute, country or sex and watch the number move. Explore why a single year
                    shifts your place by hundreds of millions — and see a whole year of birthdays drawn as one curve.
                  </p>
                  <div className="mt-6 inline-flex items-center gap-2 text-[0.85rem] font-bold text-gold-soft">
                    <Compass size={16} /> Included with every account
                  </div>
                </div>

                <div className="space-y-3">
                  {[
                    { label: "You · 14 May 1995, India", meta: "Everyone", value: "#4,871,234,567", tone: "gold" },
                    { label: "Born exactly 5 years later · 14 May 2000", meta: "World", value: "#5,512,908,114", tone: "muted" },
                    { label: "Born in Japan instead · 14 May 1995", meta: "Japan · Everyone", value: "#44,182,730", tone: "mint" },
                  ].map((row, i) => (
                    <div
                      key={row.label}
                      className={`flex flex-col gap-1.5 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                        i === 0
                          ? "border-gold/30 bg-gold/[0.06]"
                          : "border-white/[0.07] bg-black/20"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-cream">{row.label}</p>
                        <p className="mt-0.5 text-[0.74rem] text-fog-dim">{row.meta}</p>
                      </div>
                      <p
                        className={`num text-lg font-semibold ${
                          row.tone === "gold" ? "text-gold-soft" : row.tone === "mint" ? "text-mint" : "text-fog"
                        }`}
                      >
                        {row.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function ClockDot() {
  return <span className="h-1.5 w-1.5 rounded-full bg-gold" />;
}
