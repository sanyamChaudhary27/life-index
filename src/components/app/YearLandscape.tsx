"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, ArrowLeft, ArrowRight, CalendarIcon, Globe, Info, Loader } from "../Icons";
import { formatCompact, formatInt, formatShare } from "@/lib/format";
import type { CountryOption } from "@/lib/location-types";

interface LandscapePoint {
  date: string;
  day: number;
  rank: number;
  olderShare: number;
}

interface LandscapeResponse {
  year: number;
  countryId: number;
  countryName: string;
  total: number;
  points: LandscapePoint[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const W = 760;
const H = 300;
const PAD_L = 64;
const PAD_R = 18;
const PAD_T = 20;
const PAD_B = 36;

function isLeap(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

/** Axis tick labels with enough decimals to tell neighbouring ticks apart. */
function formatRankTick(n: number, tickSpan: number): string {
  const abs = Math.abs(n);
  const units: [number, string][] = [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [unit, suffix] of units) {
    if (abs >= unit) {
      const step = tickSpan / unit;
      const decimals = step < 0.1 ? 3 : step < 1 ? 2 : step < 10 ? 1 : 0;
      return `${(n / unit).toFixed(decimals)}${suffix}`;
    }
  }
  return formatInt(n);
}

function formatDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function YearLandscape({
  countries,
  worldId,
  defaultCountryId,
  defaultYear,
  currentYear,
  realCountryName,
}: {
  countries: CountryOption[];
  worldId: number;
  defaultCountryId: number;
  defaultYear: number;
  currentYear: number;
  realCountryName: string;
}) {
  const [yearText, setYearText] = useState(String(defaultYear));
  const [countryId, setCountryId] = useState(defaultCountryId);
  const [data, setData] = useState<LandscapeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const yearNum = Number(yearText);
  const validYear = /^\d{4}$/.test(yearText) && Number.isInteger(yearNum) && yearNum >= 1900 && yearNum <= currentYear;

  const options = useMemo(
    () => [{ id: worldId, name: "World — all countries" }, ...countries.map((c) => ({ id: c.id, name: c.name }))],
    [countries, worldId],
  );

  useEffect(() => {
    if (!validYear) {
      setError("Choose a year between 1900 and " + currentYear + ".");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/rank/landscape?year=${yearNum}&countryId=${countryId}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const json = (await res.json()) as LandscapeResponse & { ok?: boolean; error?: string };
        if (!res.ok || !json.ok) {
          setError(json.error ?? "We couldn't load that year. Please try again.");
          return;
        }
        setData(json);
        setHoverIdx(null);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError("We couldn't reach the server. Check your connection and try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 160);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [validYear, yearNum, countryId, currentYear]);

  function stepYear(delta: number) {
    const base = validYear ? yearNum : defaultYear;
    const next = Math.min(currentYear, Math.max(1900, base + delta));
    setYearText(String(next));
  }

  const points = data?.points ?? [];
  const isWorld = countryId === worldId;
  const isPartialYear = validYear && yearNum === currentYear;
  const first = points[0];
  const last = points[points.length - 1];
  const spread = first && last ? last.rank - first.rank : 0;
  const hover = hoverIdx !== null && hoverIdx >= 0 && hoverIdx < points.length ? points[hoverIdx] : null;

  return (
    <section className="card relative mt-4 overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-28 top-0 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(134,210,255,0.11),transparent_65%)]" />
      <div className="relative">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">Explore · A year of birthdays</p>
            <h2 className="mt-2 font-display text-[2rem] leading-none text-cream sm:text-[2.3rem]">
              The same year, <em className="italic text-gradient-gold">365 different places.</em>
            </h2>
            <p className="mt-3 text-[0.9rem] leading-relaxed text-fog">
              Pick your birth year. Each point on the line is the seniority rank today of someone born on that day of
              the year {isWorld ? "anywhere in the world" : data ? `in ${data.countryName}` : "in the chosen population"}.
              January babies start older; every day of births after them pushes December babies further back.
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="field-label">Year</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepYear(-1)}
                  disabled={validYear ? yearNum <= 1900 : false}
                  aria-label="Previous year"
                  className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[0.9rem] border border-white/10 bg-white/[0.04] text-cream transition-colors hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft size={16} />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label="Year"
                  min={1900}
                  max={currentYear}
                  value={yearText}
                  onChange={(e) => setYearText(e.target.value)}
                  className="field num !w-[6.2rem] text-center font-semibold"
                />
                <button
                  type="button"
                  onClick={() => stepYear(1)}
                  disabled={validYear ? yearNum >= currentYear : false}
                  aria-label="Next year"
                  className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[0.9rem] border border-white/10 bg-white/[0.04] text-cream transition-colors hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
            <div className="min-w-0 sm:w-64">
              <label className="field-label" htmlFor="landscape-country">
                Population
              </label>
              <select
                id="landscape-country"
                className="field !py-[0.72rem]"
                value={countryId}
                onChange={(e) => setCountryId(Number(e.target.value))}
              >
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-fog-dim">Jump to</span>
          <button
            type="button"
            onClick={() => setYearText(String(defaultYear))}
            className={`rounded-full border px-3.5 py-1.5 text-[0.76rem] font-semibold transition-colors ${
              validYear && yearNum === defaultYear
                ? "border-gold/40 bg-gold/[0.1] text-gold-soft"
                : "border-white/10 bg-white/[0.03] text-fog hover:text-cream"
            }`}
          >
            Your birth year · {defaultYear}
          </button>
          <button
            type="button"
            onClick={() => setYearText("1950")}
            className={`rounded-full border px-3.5 py-1.5 text-[0.76rem] font-semibold transition-colors ${
              validYear && yearNum === 1950
                ? "border-gold/40 bg-gold/[0.1] text-gold-soft"
                : "border-white/10 bg-white/[0.03] text-fog hover:text-cream"
            }`}
          >
            1950
          </button>
          <button
            type="button"
            onClick={() => setYearText("1990")}
            className={`rounded-full border px-3.5 py-1.5 text-[0.76rem] font-semibold transition-colors ${
              validYear && yearNum === 1990
                ? "border-gold/40 bg-gold/[0.1] text-gold-soft"
                : "border-white/10 bg-white/[0.03] text-fog hover:text-cream"
            }`}
          >
            1990
          </button>
          <button
            type="button"
            onClick={() => setYearText(String(currentYear))}
            className={`rounded-full border px-3.5 py-1.5 text-[0.76rem] font-semibold transition-colors ${
              validYear && yearNum === currentYear
                ? "border-gold/40 bg-gold/[0.1] text-gold-soft"
                : "border-white/10 bg-white/[0.03] text-fog hover:text-cream"
            }`}
          >
            This year
          </button>
          {countryId !== defaultCountryId && (
            <button
              type="button"
              onClick={() => setCountryId(defaultCountryId)}
              className="ml-auto text-[0.76rem] font-semibold text-fog underline decoration-white/20 underline-offset-4 transition-colors hover:text-gold-soft"
            >
              Focus on {realCountryName}
            </button>
          )}
        </div>

        {/* Stats */}
        {first && last && !error && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.08] bg-black/25 p-4">
              <p className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-fog-dim">
                <CalendarIcon size={12} /> Earliest birthday
              </p>
              <p className="num mt-2 text-[1.35rem] font-extrabold leading-none text-cream">#{formatInt(first.rank)}</p>
              <p className="mt-1.5 text-[0.76rem] text-fog">
                {formatDay(first.date)} · {formatShare(first.olderShare)} older
              </p>
            </div>
            <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] p-4">
              <p className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-gold-soft/80">
                <CalendarIcon size={12} /> Latest birthday
              </p>
              <p className="num mt-2 text-[1.35rem] font-extrabold leading-none text-cream">#{formatInt(last.rank)}</p>
              <p className="mt-1.5 text-[0.76rem] text-fog">
                {formatDay(last.date)} · {formatShare(last.olderShare)} older
              </p>
            </div>
            <div className="rounded-2xl border border-sky/20 bg-sky/[0.045] p-4">
              <p className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-sky/85">
                <Globe size={12} /> A year of births is worth
              </p>
              <p className="num mt-2 text-[1.35rem] font-extrabold leading-none text-sky">
                {formatInt(Math.abs(spread))} <span className="text-[0.8rem] font-bold text-fog">places</span>
              </p>
              <p className="mt-1.5 text-[0.76rem] text-fog">
                {isPartialYear
                  ? `So far in ${data?.year} — the full year will stretch further.`
                  : `Roughly the babies born ${isWorld ? "worldwide" : `in ${data?.countryName}`} in ${data?.year}.`}
              </p>
            </div>
          </div>
        )}

        {/* Chart */}
        <div className="relative mt-5">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-4 text-sm text-[#ffd3d9]"
            >
              <Alert size={17} className="mt-0.5 shrink-0 text-rose" />
              <span>{error}</span>
            </div>
          ) : !data ? (
            <div className="skeleton h-[280px] w-full rounded-2xl sm:h-[320px]" />
          ) : points.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center rounded-2xl border border-dashed border-white/12 text-sm text-fog">
              No birthdays have happened yet in {data.year}. Pick a year up to {currentYear}.
            </div>
          ) : (
            <>
              {/* Live readout */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[0.8rem]">
                <div className="flex items-center gap-2 text-fog">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-cream">
                    <span className="h-2 w-2 rounded-full bg-gold" /> Seniority rank today
                  </span>
                  <span className="text-fog-dim">·</span>
                  <span>
                    {data.countryName} · population {formatCompact(data.total, 2)}
                  </span>
                </div>
                <div className="num flex items-center gap-3 text-[0.78rem] text-fog">
                  {hover ? (
                    <>
                      <span className="text-cream">{formatDay(hover.date)}</span>
                      <span className="font-bold text-gold-soft">#{formatInt(hover.rank)}</span>
                      <span>{formatShare(hover.olderShare)} older</span>
                    </>
                  ) : (
                    <span className="flex items-center gap-1.5 text-fog-dim">
                      <Info size={12} /> Hover or drag across the line
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`relative transition-opacity duration-200 ${loading ? "opacity-55" : "opacity-100"}`}
              >
                <LandscapeChart
                  data={data}
                  points={points}
                  hoverIdx={hoverIdx}
                  onHover={setHoverIdx}
                />
                {hover && <Tooltip data={data} hover={hover} daysInYear={isLeap(data.year) ? 366 : 365} points={points} />}
                {loading && (
                  <span className="pointer-events-none absolute right-3 top-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-ink/80 px-3 py-1 text-[0.7rem] font-semibold text-fog">
                    <Loader size={12} /> updating
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        <p className="mt-4 flex items-start gap-2 text-[0.74rem] leading-relaxed text-fog-dim">
          <Info size={13} className="mt-0.5 shrink-0 text-fog" />
          Everyone on the line is compared with the same population as it stands today — not as it stood in that year.
          A lower rank means older. The gap between January and December is, almost exactly, the number of babies born
          in that population that year.
        </p>
      </div>
    </section>
  );
}

function LandscapeChart({
  data,
  points,
  hoverIdx,
  onHover,
}: {
  data: LandscapeResponse;
  points: LandscapePoint[];
  hoverIdx: number | null;
  onHover: (idx: number | null) => void;
}) {
  const year = data.year;
  const daysInYear = isLeap(year) ? 366 : 365;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  let lo = Infinity;
  let hi = -Infinity;
  for (const p of points) {
    if (p.rank < lo) lo = p.rank;
    if (p.rank > hi) hi = p.rank;
  }
  const span = Math.max(1, hi - lo);
  const pad = span * 0.08;
  const top = lo - pad;
  const bottom = hi + pad;

  const x = (day: number) => PAD_L + ((day - 1) / (daysInYear - 1)) * plotW;
  const y = (rank: number) => PAD_T + ((rank - top) / (bottom - top)) * plotH;

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.day).toFixed(2)},${y(p.rank).toFixed(2)}`).join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const lastDay = last.day;
  const baseY = PAD_T + plotH;
  const areaPath = `${linePath} L${x(last.day).toFixed(2)},${baseY.toFixed(2)} L${x(first.day).toFixed(2)},${baseY.toFixed(2)} Z`;

  // y grid
  const yTicks = [0, 1, 2, 3].map((i) => top + ((bottom - top) * i) / 3);

  // month ticks
  const yearStart = Date.UTC(year, 0, 1);
  const monthTicks: { day: number; label: string }[] = [];
  for (let m = 0; m < 12; m++) {
    const day = Math.floor((Date.UTC(year, m, 1) - yearStart) / 86_400_000) + 1;
    if (day <= lastDay) monthTicks.push({ day, label: MONTHS[m] });
  }

  const hover = hoverIdx !== null && hoverIdx >= 0 && hoverIdx < points.length ? points[hoverIdx] : null;

  function handleMove(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const vbX = ((e.clientX - rect.left) / rect.width) * W;
    const frac = Math.min(1, Math.max(0, (vbX - PAD_L) / plotW));
    const day = 1 + frac * (daysInYear - 1);
    const idx = Math.min(points.length - 1, Math.max(0, Math.round(day - 1)));
    onHover(idx);
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full touch-pan-y select-none"
      role="img"
      aria-label={`Seniority rank today for people born on each day of ${year} in ${data.countryName}. Hover or drag to read individual days.`}
      onPointerMove={handleMove}
      onPointerDown={handleMove}
      onPointerLeave={() => onHover(null)}
      onPointerCancel={() => onHover(null)}
    >
      <defs>
        <linearGradient id="ls-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffe2ae" />
          <stop offset="55%" stopColor="#f3ba63" />
          <stop offset="100%" stopColor="#e79d4d" />
        </linearGradient>
        <linearGradient id="ls-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3ba63" stopOpacity="0.26" />
          <stop offset="70%" stopColor="#f3ba63" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#f3ba63" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* horizontal grid */}
      {yTicks.map((v, i) => (
        <g key={i}>
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={y(v)}
            y2={y(v)}
            stroke="rgba(255,255,255,0.07)"
            strokeDasharray={i === 0 ? undefined : "3 5"}
          />
          <text
            x={PAD_L - 10}
            y={y(v) + 3.5}
            textAnchor="end"
            fontSize="10.5"
            fill="#7c8599"
            fontFamily="JetBrains Mono Variable, ui-monospace, monospace"
          >
            {formatRankTick(Math.round(v), (bottom - top) / 3)}
          </text>
        </g>
      ))}

      {/* month ticks */}
      {monthTicks.map((m) => (
        <g key={m.label}>
          <line x1={x(m.day)} x2={x(m.day)} y1={baseY} y2={baseY + 5} stroke="rgba(255,255,255,0.18)" />
          <text x={x(m.day)} y={baseY + 20} textAnchor="middle" fontSize="10.5" fill="#7c8599">
            {m.label}
          </text>
        </g>
      ))}

      {/* area + line */}
      <path d={areaPath} fill="url(#ls-area)" />
      <path
        d={linePath}
        fill="none"
        stroke="url(#ls-line)"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* endpoints */}
      <circle cx={x(first.day)} cy={y(first.rank)} r="3.2" fill="#ffffff" />
      <circle cx={x(last.day)} cy={y(last.rank)} r="3.2" fill="#ffffff" />

      {/* hover crosshair */}
      {hover && (
        <g pointerEvents="none">
          <line
            x1={x(hover.day)}
            x2={x(hover.day)}
            y1={PAD_T}
            y2={baseY}
            stroke="rgba(255,255,255,0.22)"
            strokeDasharray="4 4"
          />
          <circle cx={x(hover.day)} cy={y(hover.rank)} r="9" fill="rgba(243,186,99,0.18)" />
          <circle cx={x(hover.day)} cy={y(hover.rank)} r="4.6" fill="#f3ba63" stroke="#05070d" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

function Tooltip({
  data,
  hover,
  daysInYear,
  points,
}: {
  data: LandscapeResponse;
  hover: LandscapePoint;
  daysInYear: number;
  points: LandscapePoint[];
}) {
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  let lo = Infinity;
  let hi = -Infinity;
  for (const p of points) {
    if (p.rank < lo) lo = p.rank;
    if (p.rank > hi) hi = p.rank;
  }
  const span = Math.max(1, hi - lo);
  const pad = span * 0.08;
  const top = lo - pad;
  const bottom = hi + pad;

  const px = PAD_L + ((hover.day - 1) / (daysInYear - 1)) * plotW;
  const py = PAD_T + ((hover.rank - top) / (bottom - top)) * plotH;
  const leftPct = Math.min(86, Math.max(14, (px / W) * 100));
  const topPct = (py / H) * 100;

  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-xl border border-gold/30 bg-[#0b101c]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md"
      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
      role="status"
    >
      <p className="whitespace-nowrap text-[0.74rem] font-semibold text-fog">{formatDay(hover.date)}</p>
      <p className="num mt-1 whitespace-nowrap text-[1.05rem] font-extrabold leading-none text-gold-soft">
        #{formatInt(hover.rank)}
      </p>
      <p className="mt-1 whitespace-nowrap text-[0.7rem] text-fog">
        {formatShare(hover.olderShare)} of {data.countryName} older
      </p>
    </div>
  );
}
