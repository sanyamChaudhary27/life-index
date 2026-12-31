"use client";

import { useMemo, useRef, useState } from "react";
import { formatAxisCount, formatInt } from "@/lib/format";
import { ArrowUpRight } from "../Icons";

interface Point {
  t: number;
  label: string;
  rank: number;
}

const W = 760;
const H = 330;
const PAD = { l: 58, r: 20, t: 26, b: 42 };

function smoothLine(xs: number[], ys: number[]): string {
  if (xs.length === 0) return "";
  if (xs.length === 1) return `M ${xs[0]} ${ys[0]}`;
  let d = `M ${xs[0]} ${ys[0]}`;
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[Math.max(0, i - 1)];
    const y0 = ys[Math.max(0, i - 1)];
    const x1 = xs[i];
    const y1 = ys[i];
    const x2 = xs[i + 1];
    const y2 = ys[i + 1];
    const x3 = xs[Math.min(xs.length - 1, i + 2)];
    const y3 = ys[Math.min(xs.length - 1, i + 2)];
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
  }
  return d;
}

function pointTitle(label: string, endLabel: string): string {
  if (label === "Born") return "The day you were born";
  if (label === "Now") return endLabel === "Today" ? "Today" : "At that moment";
  return label.includes("mo") ? `Age ${label}` : `On your ${label}${label.endsWith("1") && label !== "11" ? "st" : label.endsWith("2") && label !== "12" ? "nd" : label.endsWith("3") && label !== "13" ? "rd" : "th"} birthday`;
}

export default function RankJourneyChart({
  points,
  rankAtBirth,
  endLabel = "Today",
  eyebrow = "Your rank through life",
  title = "A one-way climb",
}: {
  points: Point[];
  rankAtBirth: number | null;
  /** Label for the chart's final anchor ("Today" or "That day"). */
  endLabel?: string;
  eyebrow?: string;
  title?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const geo = useMemo(() => {
    const t0 = points[0]?.t ?? 0;
    const t1 = points[points.length - 1]?.t ?? 1;
    const span = Math.max(1, t1 - t0);
    const ranks = points.map((p) => p.rank);
    const minR = Math.min(...ranks);
    const maxR = Math.max(...ranks);
    const rangePad = (maxR - minR) * 0.1 || Math.max(1, maxR * 0.02);
    const lo = minR - rangePad;
    const hi = maxR + rangePad;
    const innerW = W - PAD.l - PAD.r;
    const innerH = H - PAD.t - PAD.b;
    const x = (t: number) => PAD.l + ((t - t0) / span) * innerW;
    const y = (rank: number) => PAD.t + ((rank - lo) / (hi - lo)) * innerH;
    const xs = points.map((p) => x(p.t));
    const ys = points.map((p) => y(p.rank));
    const line = smoothLine(xs, ys);
    const area = xs.length > 1 ? `${line} L ${xs[xs.length - 1]} ${H - PAD.b} L ${xs[0]} ${H - PAD.b} Z` : "";
    const yTicks = [0, 1, 2, 3].map((i) => {
      const rank = lo + ((hi - lo) * i) / 3;
      return { rank, y: y(rank) };
    });
    return { t0, t1, xs, ys, line, area, yTicks, x };
  }, [points]);

  const first = points[0];
  const last = points[points.length - 1];
  const startRank = rankAtBirth ?? first?.rank ?? 0;
  const climbed = Math.max(0, startRank - (last?.rank ?? startRank));
  const sinceLabel = first?.label === "Born" ? "since the day you were born" : "since 1950";

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg || points.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const xSvg = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < geo.xs.length; i++) {
      const d = Math.abs(geo.xs[i] - xSvg);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    setHover(best);
  }

  const active = hover !== null ? hover : null;
  const tooltipLeftPct = active !== null ? (geo.xs[active] / W) * 100 : 0;
  const tooltipTopPct = active !== null ? (geo.ys[active] / H) * 100 : 0;

  return (
    <article className="card relative flex h-full flex-col overflow-hidden p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-2 text-[1.25rem] font-bold tracking-tight text-cream">{title}</h2>
        </div>
        <div className="text-right">
          <p className="num text-[1.5rem] font-semibold leading-none text-gradient-gold">
            +{formatInt(climbed)}
          </p>
          <p className="mt-1 max-w-[15rem] text-[0.76rem] leading-snug text-fog">
            places climbed {sinceLabel}
          </p>
        </div>
      </div>

      <div className="relative mt-5 flex-1" onPointerLeave={() => setHover(null)}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="h-[300px] w-full touch-pan-y sm:h-[330px]"
          role="img"
          aria-label={`Line chart of your seniority rank from birth to ${endLabel === "Today" ? "today" : "that moment"}. The line rises as your rank improves.`}
          onPointerMove={onMove}
          onPointerDown={onMove}
        >
          <defs>
            <linearGradient id="journey-line" x1="0" y1="0" x2="1" y2="0">
              <stop stopColor="#63E6C3" />
              <stop offset="0.5" stopColor="#F3BA63" />
              <stop offset="1" stopColor="#FFE2B0" />
            </linearGradient>
            <linearGradient id="journey-fill" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#F3BA63" stopOpacity="0.22" />
              <stop offset="1" stopColor="#F3BA63" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Y grid */}
          {geo.yTicks.map((tick) => (
            <g key={tick.y}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={tick.y}
                y2={tick.y}
                stroke="rgba(255,255,255,0.07)"
                strokeDasharray="3 6"
              />
              <text
                x={PAD.l - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-[#7c8599] font-mono text-[11px]"
              >
                {formatAxisCount(tick.rank)}
              </text>
            </g>
          ))}

          {/* X labels */}
          <text x={PAD.l} y={H - 14} className="fill-[#7c8599] text-[11px]">
            {first?.label === "Born"
              ? `Born · ${new Date(first.t).getUTCFullYear()}`
              : `Start · ${new Date(first?.t ?? 0).getUTCFullYear()}`}
          </text>
          <text x={W - PAD.r} y={H - 14} textAnchor="end" className="fill-[#a7afc0] text-[11px] font-semibold">
            {endLabel}
          </text>
          <text x={(PAD.l + W - PAD.r) / 2} y={H - 14} textAnchor="middle" className="fill-[#7c8599] text-[11px]">
            {new Date(first ? (first.t + (last?.t ?? first.t)) / 2 : 0).getUTCFullYear()}
          </text>

          {geo.area && <path d={geo.area} fill="url(#journey-fill)" />}
          <path d={geo.line} fill="none" stroke="url(#journey-line)" strokeWidth="2.6" strokeLinecap="round" />

          {/* Start & end markers */}
          {geo.xs.length > 0 && (
            <>
              <circle cx={geo.xs[0]} cy={geo.ys[0]} r="4" fill="#63E6C3" />
              <circle cx={geo.xs[geo.xs.length - 1]} cy={geo.ys[geo.ys.length - 1]} r="10" fill="#F3BA63" fillOpacity="0.18" />
              <circle cx={geo.xs[geo.xs.length - 1]} cy={geo.ys[geo.ys.length - 1]} r="5" fill="#FFE2B0" />
            </>
          )}

          {/* Hover guide */}
          {active !== null && (
            <g>
              <line
                x1={geo.xs[active]}
                x2={geo.xs[active]}
                y1={PAD.t}
                y2={H - PAD.b}
                stroke="rgba(255,255,255,0.25)"
                strokeDasharray="3 4"
              />
              <circle cx={geo.xs[active]} cy={geo.ys[active]} r="5.5" fill="#FFF6E4" stroke="#F3BA63" strokeWidth="2" />
            </g>
          )}
        </svg>

        {active !== null && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] whitespace-nowrap rounded-xl border border-white/12 bg-[#0c1220]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md"
            style={{
              left: `${Math.min(88, Math.max(12, tooltipLeftPct))}%`,
              top: `${tooltipTopPct}%`,
            }}
          >
            <p className="text-[0.72rem] font-semibold text-fog">{pointTitle(points[active].label, endLabel)}</p>
            <p className="num mt-0.5 text-[0.95rem] font-semibold text-gold-soft">
              #{formatInt(points[active].rank)}
            </p>
            <p className="mt-0.5 text-[0.68rem] text-fog-dim">
              {new Date(points[active].t).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4 text-[0.8rem] text-fog">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-mint" />
          {first ? `Born at #${formatInt(first.rank)}` : "No history yet"}
        </span>
        <span className="text-[0.76rem] text-fog-dim">Hover the line to explore any birthday</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-gold-soft">
          <ArrowUpRight size={14} /> {endLabel} at #{last ? formatInt(last.rank) : "—"}
        </span>
      </div>
    </article>
  );
}
