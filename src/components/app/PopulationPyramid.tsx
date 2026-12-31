import type { PyramidPoint } from "@/lib/snapshot";
import { formatCompact, formatInt } from "@/lib/format";

export default function PopulationPyramid({
  pyramid,
  year,
  cohortLabel,
  aliveWord = "today",
}: {
  pyramid: PyramidPoint[];
  year: number;
  cohortLabel: string;
  /** "today" on the live dashboard, "then" in a saved-moment dossier. */
  aliveWord?: string;
}) {
  const maxSide = Math.max(1, ...pyramid.map((g) => Math.max(g.male, g.female)));
  const rows = [...pyramid].reverse();
  const totalWorld = pyramid.reduce((a, g) => a + g.male + g.female, 0);
  const userGroup = pyramid.find((g) => g.isUserCohort);
  const userShare = userGroup ? ((userGroup.male + userGroup.female) / totalWorld) * 100 : 0;
  const billions = (totalWorld / 1e9).toFixed(2).replace(/0$/, "");

  return (
    <article className="card relative flex h-full flex-col overflow-hidden p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">The shape of {billions} billion</p>
          <h2 className="mt-2 text-[1.25rem] font-bold tracking-tight text-cream">Humanity by age</h2>
        </div>
        <span className="chip">World · {year} estimate</span>
      </div>

      <div className="mt-5 flex items-center justify-between text-[0.72rem] font-semibold text-fog-dim">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-sky" /> Men
        </span>
        <span className="text-fog-dim">{formatCompact(totalWorld, 2)} people</span>
        <span className="inline-flex items-center gap-1.5">
          Women <span className="h-2 w-2 rounded-sm bg-rose" />
        </span>
      </div>

      <div className="mt-3 space-y-[3px]">
        {rows.map((g) => {
          const malePct = (g.male / maxSide) * 100;
          const femalePct = (g.female / maxSide) * 100;
          const total = g.male + g.female;
          return (
            <div
              key={g.label}
              title={`Ages ${g.label} · ${formatInt(total)} people (${formatCompact(g.male)} men, ${formatCompact(g.female)} women)`}
              className={`grid grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] items-center gap-1.5 rounded-md py-[2px] ${
                g.isUserCohort ? "bg-gold/[0.09]" : ""
              }`}
            >
              <div className="flex h-[15px] items-center justify-end">
                <div
                  className={`h-full rounded-l-[4px] ${
                    g.isUserCohort
                      ? "bg-gradient-to-l from-gold to-gold-soft shadow-[0_0_14px_rgba(243,186,99,0.35)]"
                      : "bg-gradient-to-l from-sky/85 to-sky/35"
                  }`}
                  style={{ width: `${Math.max(0.8, malePct)}%` }}
                />
              </div>
              <div
                className={`text-center font-mono text-[0.64rem] leading-none ${
                  g.isUserCohort ? "font-bold text-gold-soft" : "text-fog-dim"
                }`}
              >
                {g.label}
              </div>
              <div className="flex h-[15px] items-center justify-start">
                <div
                  className={`h-full rounded-r-[4px] ${
                    g.isUserCohort
                      ? "bg-gradient-to-r from-gold to-gold-soft shadow-[0_0_14px_rgba(243,186,99,0.35)]"
                      : "bg-gradient-to-r from-rose/85 to-rose/35"
                  }`}
                  style={{ width: `${Math.max(0.8, femalePct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 rounded-2xl border border-gold/20 bg-gold/[0.05] px-4 py-3.5 text-[0.82rem] leading-relaxed text-fog">
        <span className="font-bold text-gold-soft">Your age group is {cohortLabel}.</span>{" "}
        {userGroup ? (
          <>
            About <span className="font-semibold text-cream">{formatCompact(userGroup.male + userGroup.female)}</span>{" "}
            people alive {aliveWord} share that five-year band — {userShare.toFixed(1)}% of humanity.
          </>
        ) : (
          "The highlighted band shows where you sit in the world's age structure."
        )}
      </div>
    </article>
  );
}
