import type { SnapshotBirth, RankSnapshotData } from "@/lib/snapshot";
import { formatCompact, formatInt } from "@/lib/format";
import { CalendarIcon, Globe, HeartPulse, Moon, Sunrise, Wind } from "../Icons";

export default function LifeInNumbers({
  facts,
  birth,
}: {
  facts: RankSnapshotData["facts"];
  birth: SnapshotBirth;
}) {
  const tiles = [
    {
      icon: Sunrise,
      value: formatInt(facts.daysAlive),
      unit: "days",
      label: "Days on Earth",
      sub: "every sunrise since you arrived",
    },
    {
      icon: Globe,
      value: facts.ageYears.toFixed(2),
      unit: "orbits",
      label: "Trips around the Sun",
      sub: "at 365.2425 days a year",
    },
    {
      icon: CalendarIcon,
      value: formatInt(facts.leapDays),
      unit: "leap days",
      label: "Extra days from leap years",
      sub: "29 Februaries lived through",
    },
    {
      icon: Moon,
      value: formatInt(Math.floor(facts.fullMoons)),
      unit: "full moons",
      label: "Full moons risen",
      sub: "≈ one every 29.53 days",
    },
    {
      icon: HeartPulse,
      value: formatCompact(facts.heartbeats, 2),
      unit: "beats",
      label: "Heartbeats (estimate)",
      sub: "at an average 72 beats a minute",
    },
    {
      icon: Wind,
      value: formatCompact(facts.breaths, 1),
      unit: "breaths",
      label: "Breaths taken (estimate)",
      sub: "at 16 breaths a minute",
    },
  ];

  return (
    <article className="card relative overflow-hidden p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Life in numbers</p>
          <h2 className="mt-2 font-display text-[1.9rem] leading-none text-cream sm:text-[2.2rem]">
            Your time, counted <em className="italic text-gradient-gold">sideways.</em>
          </h2>
        </div>
        <p className="max-w-sm text-[0.78rem] leading-relaxed text-fog-dim sm:text-right">
          Born {birth.weekday}, {birth.localDateLabel}
          {birth.localTimeLabel ? ` at ${birth.localTimeLabel}` : ""}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <div
              key={t.label}
              className="group relative rounded-2xl border border-white/[0.07] bg-black/20 p-4 transition-colors hover:border-white/15 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 break-words font-display text-[1.5rem] leading-[1.05] text-cream sm:text-[2.1rem] sm:leading-none">
                  {t.value}
                  <span className="ml-1.5 inline-block font-sans text-[0.72rem] font-semibold tracking-wide text-gold-soft">
                    {t.unit}
                  </span>
                </p>
                <Icon size={17} className="mt-0.5 hidden shrink-0 text-fog-dim transition-colors group-hover:text-gold-soft sm:block" />
              </div>
              <p className="mt-3 text-[0.8rem] font-bold text-cream/90">{t.label}</p>
              <p className="mt-0.5 text-[0.72rem] leading-snug text-fog-dim">{t.sub}</p>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[0.72rem] leading-relaxed text-fog-dim">
        Days, orbits and leap days are exact given your recorded birth minute. Heartbeats and breaths are playful
        estimates, not measurements. Nanosecond age counts elapsed time; the precision badge on your age clock shows
        how exact your birth record can truly be.
      </p>
    </article>
  );
}
