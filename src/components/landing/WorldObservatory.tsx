"use client";

import { useEffect, useRef, useState } from "react";
import type { WorldLive } from "@/lib/engine";
import { formatInt } from "@/lib/format";
import { Pulse } from "../Icons";

function OrbitRing({
  size,
  duration,
  reverse = false,
  delay = 0,
  dot = true,
  color = "mint",
  opacity = 1,
}: {
  size: number;
  duration: number;
  reverse?: boolean;
  delay?: number;
  dot?: boolean;
  color?: "mint" | "gold" | "sky";
  opacity?: number;
}) {
  const dotColor =
    color === "mint"
      ? "bg-mint shadow-[0_0_18px_4px_rgba(99,230,195,0.55)]"
      : color === "gold"
        ? "bg-gold-soft shadow-[0_0_18px_4px_rgba(243,186,99,0.55)]"
        : "bg-sky shadow-[0_0_18px_4px_rgba(134,210,255,0.5)]";
  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 rounded-full border border-white/[0.065]"
      style={{
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        opacity,
        animation: `${reverse ? "orbit-reverse" : "orbit"} ${duration}s linear infinite`,
        animationDelay: `${delay}s`,
      }}
    >
      {dot && (
        <span
          className={`absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${dotColor}`}
        />
      )}
    </div>
  );
}

/**
 * The hero's live "world observatory": a projected world population counter
 * that ticks locally from UN annual flows between server refreshes.
 */
export default function WorldObservatory({ initial }: { initial: WorldLive }) {
  const [now, setNow] = useState(initial.now);
  const startRef = useRef<number>(0);

  useEffect(() => {
    startRef.current = performance.now();
    const id = window.setInterval(() => {
      setNow(initial.now + (performance.now() - startRef.current));
    }, 120);
    return () => window.clearInterval(id);
  }, [initial.now]);

  const elapsedSec = Math.max(0, (now - initial.now) / 1000);
  const population = initial.population + initial.netPerSecond * elapsedSec;
  const birthsToday = initial.birthsToday + initial.birthsPerSecond * elapsedSec;
  const deathsToday = initial.deathsToday + initial.deathsPerSecond * elapsedSec;
  const netToday = initial.netToday + initial.netPerSecond * elapsedSec;

  const secPerBirth = initial.birthsPerSecond > 0 ? 1 / initial.birthsPerSecond : 0;
  const secPerDeath = initial.deathsPerSecond > 0 ? 1 / initial.deathsPerSecond : 0;

  return (
    <div className="card relative overflow-hidden p-6 sm:p-7">
      {/* soft glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(99,230,195,0.12),transparent_65%)]" />

      <div className="relative flex items-center justify-between gap-3">
        <span className="chip !border-mint/25 !bg-mint/[0.07] !text-mint">
          <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse-dot" />
          Live estimate
        </span>
        <span className="text-[0.7rem] font-semibold tracking-wide text-fog-dim">UN WPP 2024 · {initial.year}</span>
      </div>

      {/* Orbital visual + counter */}
      <div className="relative mt-4 flex h-[300px] items-center justify-center sm:h-[320px]">
        <OrbitRing size={292} duration={70} dot color="mint" />
        <OrbitRing size={224} duration={52} reverse dot color="gold" />
        <OrbitRing size={158} duration={40} dot={false} opacity={0.7} />
        <OrbitRing size={110} duration={28} reverse dot={false} color="sky" opacity={0.5} />

        <div className="relative z-10 px-4 text-center">
          <p className="eyebrow">People alive right now</p>
          <p
            className="num mt-3 text-[2.15rem] font-semibold leading-none text-cream sm:text-[2.7rem] xl:text-[2.45rem] 2xl:text-[2.75rem]"
            aria-live="off"
          >
            {formatInt(population)}
          </p>
          <p className="mx-auto mt-3 flex max-w-[15rem] items-center justify-center gap-1.5 text-[0.78rem] leading-snug text-fog">
            <Pulse size={13} className="text-mint" />
            Growing by about {formatInt(Math.abs(initial.netPerDay))} people a day
          </p>
        </div>
      </div>

      {/* Flows */}
      <div className="relative mt-2 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <div className="flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-fog">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            Births today
          </div>
          <p className="num mt-2 text-xl font-semibold text-cream sm:text-[1.4rem]">{formatInt(birthsToday)}</p>
          <p className="mt-1 text-[0.74rem] text-fog-dim">
            <span className="font-mono text-mint">{initial.birthsPerSecond.toFixed(2)}</span> every second · 1 every{" "}
            {secPerBirth.toFixed(2)} s
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <div className="flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-fog">
            <span className="h-1.5 w-1.5 rounded-full bg-rose" />
            Deaths today
          </div>
          <p className="num mt-2 text-xl font-semibold text-cream sm:text-[1.4rem]">{formatInt(deathsToday)}</p>
          <p className="mt-1 text-[0.74rem] text-fog-dim">
            <span className="font-mono text-rose">{initial.deathsPerSecond.toFixed(2)}</span> every second · 1 every{" "}
            {secPerDeath.toFixed(2)} s
          </p>
        </div>
      </div>

      {/* Day progress + net */}
      <div className="relative mt-4">
        <div className="flex items-center justify-between text-[0.74rem] text-fog">
          <span>Net growth today</span>
          <span className="num font-semibold text-gold-soft">+{formatInt(Math.max(0, netToday))}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-mint via-gold to-gold-soft"
            style={{ width: `${Math.max(1.5, initial.dayProgress * 100)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[0.7rem] text-fog-dim">
          <span>{formatInt(initial.birthsPerDay)} births / day</span>
          <span>{formatInt(initial.deathsPerDay)} deaths / day</span>
        </div>
      </div>

      <p className="relative mt-5 border-t border-white/[0.07] pt-4 text-[0.72rem] leading-relaxed text-fog-dim">
        Projected from UN World Population Prospects 2024 annual births, deaths and 1 January population. No public
        registry counts every birth and death in real time.
      </p>
    </div>
  );
}
