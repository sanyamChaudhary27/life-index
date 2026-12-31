import Reveal from "../Reveal";
import { Clock, Info, Shield } from "../Icons";
import { formatInt } from "@/lib/format";

export interface PrecisionRow {
  title: string;
  example: string;
  window: string;
  margin: number;
  note: string;
  highlight?: boolean;
}

export default function PrecisionSection({ rows }: { rows: PrecisionRow[] }) {
  return (
    <section id="precision" className="relative scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
          <Reveal>
            <p className="eyebrow">Honest precision</p>
            <h2 className="mt-4 font-display text-[2.6rem] leading-[1.02] tracking-[-0.02em] text-cream sm:text-[3.6rem]">
              As close to exact as the data <em className="italic text-gradient-gold">allows.</em>
            </h2>
            <p className="mt-5 max-w-lg text-[1.02rem] leading-relaxed text-fog">
              A lot of apps would show you a big confident number. We&apos;d rather show you the number and its
              shadow. Births are not evenly spread through a minute — so not knowing the second moves your rank by
              about a hundred places, not more. A whole day of uncertainty moves it by hundreds of thousands.
            </p>

            <div className="mt-7 rounded-2xl border border-gold/20 bg-gold/[0.055] p-5">
              <p className="flex items-start gap-2.5 font-display text-[1.45rem] leading-snug text-cream">
                <Clock size={20} className="mt-1.5 shrink-0 text-gold" />
                <span>
                  The nanosecond clock is real.
                  <br />
                  The nanosecond <em className="italic text-gold-soft">birth record</em> is not.
                </span>
              </p>
              <p className="mt-3 pl-[1.85rem] text-[0.86rem] leading-relaxed text-fog">
                Your dashboard counts elapsed time down to nanoseconds from a server-synced clock. But no civil
                registry on Earth records birth to better than the minute. We show the nanoseconds because time
                really does pass; we label the precision because honesty is part of the product.
              </p>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-7">
                <p className="text-sm font-bold text-cream">What your input buys you</p>
                <span className="hidden text-[0.72rem] text-fog-dim sm:block">World · 2026 cohort</span>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {rows.map((row) => (
                  <div
                    key={row.title}
                    className={`grid gap-2 px-5 py-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6 sm:px-7 ${
                      row.highlight ? "bg-mint/[0.035]" : ""
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[0.95rem] font-bold text-cream">{row.title}</p>
                        {row.highlight && (
                          <span className="rounded-full bg-gold px-2 py-0.5 text-[0.6rem] font-extrabold uppercase tracking-[0.14em] text-[#1b1305]">
                            Best possible
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[0.82rem] text-fog">{row.example}</p>
                      <p className="mt-1 text-[0.76rem] text-fog-dim">{row.window}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="num text-[1.35rem] font-semibold text-gold-soft sm:text-[1.55rem]">
                        ±{formatInt(row.margin)}
                      </p>
                      <p className="mt-0.5 text-[0.72rem] text-fog-dim">{row.note}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-start gap-2.5 border-t border-white/[0.07] bg-black/20 px-5 py-4 text-[0.76rem] leading-relaxed text-fog-dim sm:px-7">
                <Info size={14} className="mt-0.5 shrink-0 text-fog" />
                <p>
                  Rank margin = 95% interval from your birth-time window only (births per second in the 2026 world
                  cohort). Uncertainty in the UN&apos;s own population estimates is additional and is not included in
                  this figure.
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={80}>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="card p-6">
              <p className="flex items-center gap-2 text-[0.86rem] font-bold text-cream">
                <span className="font-display text-[1.3rem] italic text-gold">01</span> Minutes are the ceiling
              </p>
              <p className="mt-2 text-[0.86rem] leading-relaxed text-fog">
                France, Germany, Scotland, the Philippines, Spain, Belgium, parts of the US and Canada, and several
                others print hour and minute on birth records. Most of the world prints only the date.
              </p>
            </div>
            <div className="card p-6">
              <p className="flex items-center gap-2 text-[0.86rem] font-bold text-cream">
                <span className="font-display text-[1.3rem] italic text-gold">02</span> Some records are quieter
              </p>
              <p className="mt-2 text-[0.86rem] leading-relaxed text-fog">
                England, Wales and Northern Ireland record a time only for multiple births. Australia&apos;s
                certificates usually don&apos;t. India&apos;s national model certificate shows the date alone — but a
                hospital&apos;s own record may still hold the minute.
              </p>
            </div>
            <div className="card p-6">
              <p className="flex items-center gap-2 text-[0.86rem] font-bold text-cream">
                <span className="font-display text-[1.3rem] italic text-gold">03</span> You can refine it later
              </p>
              <p className="mt-2 text-[0.86rem] leading-relaxed text-fog">
                Most people don&apos;t know their birth minute. If you later find it — on a hospital record, a family
                note or a document — add it in Account and we recompute your place with a margin of about ±120 places
                instead of ±172,000. Your tracked snapshots restart from that day.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={140}>
          <p className="mt-8 flex items-center justify-center gap-2 text-center text-[0.8rem] text-fog-dim">
            <Shield size={14} className="text-mint" />
            No account needed for a first look. Estimates, honestly labelled, built on UN WPP 2024.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
