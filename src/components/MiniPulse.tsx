"use client";

import { useEffect, useRef, useState } from "react";
import type { WorldLive } from "@/lib/engine";
import { formatInt } from "@/lib/format";

/** Compact ticking world population for the auth screen's side panel. */
export default function MiniPulse({ initial }: { initial: WorldLive }) {
  const [now, setNow] = useState(initial.now);
  const startRef = useRef(0);

  useEffect(() => {
    startRef.current = performance.now();
    const id = window.setInterval(() => {
      setNow(initial.now + (performance.now() - startRef.current));
    }, 150);
    return () => window.clearInterval(id);
  }, [initial.now]);

  const elapsedSec = Math.max(0, (now - initial.now) / 1000);
  const population = initial.population + initial.netPerSecond * elapsedSec;
  const birthsToday = initial.birthsToday + initial.birthsPerSecond * elapsedSec;
  const deathsToday = initial.deathsToday + initial.deathsPerSecond * elapsedSec;

  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-5 backdrop-blur-md">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-fog">
          <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse-dot" /> World right now
        </span>
        <span className="text-[0.68rem] text-fog-dim">{initial.year} projection</span>
      </div>
      <p className="num mt-3 text-[1.9rem] font-semibold leading-none text-cream">{formatInt(population)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-[0.78rem]">
        <div>
          <p className="text-fog-dim">Births today</p>
          <p className="num mt-0.5 font-semibold text-mint">{formatInt(birthsToday)}</p>
        </div>
        <div>
          <p className="text-fog-dim">Deaths today</p>
          <p className="num mt-0.5 font-semibold text-rose">{formatInt(deathsToday)}</p>
        </div>
      </div>
    </div>
  );
}
