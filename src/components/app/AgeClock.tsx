"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ServerClock } from "@/hooks/useServerClock";
import type { SnapshotBirth } from "@/lib/snapshot";
import { Clock, Info } from "../Icons";

const DAY_MS = 86_400_000;
const YEAR_MS = 365.2425 * DAY_MS;

interface AgeParts {
  years: number;
  days: number;
  hh: string;
  mm: string;
  ss: string;
  ns: string;
}

function ageParts(elapsedMs: number): AgeParts {
  const ms = Math.max(0, elapsedMs);
  const daysAlive = ms / DAY_MS;
  const years = Math.floor(daysAlive / 365.2425);
  const days = Math.floor(daysAlive - years * 365.2425);
  const rem = ms % DAY_MS;
  const h = Math.floor(rem / 3_600_000);
  const m = Math.floor((rem % 3_600_000) / 60_000);
  const s = Math.floor((rem % 60_000) / 1000);
  const fracMs = rem - Math.floor(rem / 1000) * 1000;
  const nsTotal = Math.floor(fracMs * 1_000_000);
  return {
    years,
    days,
    hh: String(h).padStart(2, "0"),
    mm: String(m).padStart(2, "0"),
    ss: String(s).padStart(2, "0"),
    ns: String(Math.max(0, Math.min(999_999_999, nsTotal))).padStart(9, "0"),
  };
}

function birthUtcLabel(utcMs: number): string {
  const d = new Date(utcMs);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })} ${d.getUTCFullYear()} · ${hh}:${mm} UTC`;
}

export default function AgeClock({
  birth,
  clock,
}: {
  birth: SnapshotBirth;
  clock: ServerClock;
}) {
  const [nowMs, setNowMs] = useState<number>(birth.utcMs);

  useEffect(() => {
    const tick = () => setNowMs(Date.now() + clock.offsetMs);
    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [clock.offsetMs]);

  const parts = ageParts(nowMs - birth.utcMs);
  const synced = clock.ready;
  const syncError = clock.rttMs / 2;
  const isMinute = birth.precision === "minute";

  return (
    <article className="card relative flex h-full flex-col overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(99,230,195,0.11),transparent_65%)]" />

      <div className="relative flex items-center justify-between gap-3">
        <p className="eyebrow">Age clock</p>
        <span
          className={`chip ${isMinute ? "!border-gold/25 !bg-gold/[0.07] !text-gold-soft" : "!border-white/10 !text-fog"}`}
          title="How precisely your birth instant is known"
        >
          <Clock size={12} /> {isMinute ? "±30 s precision" : "±12 h precision"}
        </span>
      </div>

      <div className="relative mt-6">
        <p className="font-display text-[3.1rem] leading-[0.95] text-cream sm:text-[3.5rem] xl:text-[3.1rem] 2xl:text-[3.5rem]">
          {parts.years.toLocaleString("en-US")}
          <span className="ml-1.5 font-sans text-[0.9rem] font-semibold tracking-wide text-fog">years</span>{" "}
          {parts.days}
          <span className="ml-1.5 font-sans text-[0.9rem] font-semibold tracking-wide text-fog">days</span>
        </p>
        <p className="font-mono mt-4 text-[1.9rem] font-semibold leading-none tracking-[-0.03em] text-cream tabular-nums sm:text-[2.15rem] xl:text-[1.85rem] 2xl:text-[2.15rem]">
          {parts.hh}:{parts.mm}:{parts.ss}
          <span className="text-[0.62em] font-medium text-gradient-mint">.{parts.ns}</span>
        </p>
        <p className="mt-2 text-[0.76rem] text-fog-dim">
          years · days · hours : minutes : seconds . nanoseconds since your birth instant
        </p>
      </div>

      <div className="relative mt-6 space-y-3 border-t border-white/[0.07] pt-5 text-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="text-fog">Born</span>
          <span className="text-right font-semibold text-cream">
            {birth.weekday}, {birth.localDateLabel}
            {birth.localTimeLabel ? ` · ${birth.localTimeLabel}` : ""}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-fog">Birthplace zone</span>
          <span className="text-right font-semibold text-cream">
            {birth.timeZone} <span className="text-fog">({birth.offsetLabel})</span>
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-fog">In UTC</span>
          <span className="num text-right text-[0.82rem] text-cream/90">{birthUtcLabel(birth.utcMs)}</span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-fog">Record precision</span>
          <span className="text-right text-[0.82rem] font-semibold text-cream/90">
            {isMinute
              ? "To the minute — real instant could be up to 30 s either side"
              : "Date only — real instant could be up to 12 h either side"}
          </span>
        </div>
      </div>

      <div className="relative mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-6 text-[0.74rem] text-fog-dim">
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${synced ? "bg-mint" : "bg-gold animate-pulse-dot"}`} />
          {synced
            ? `Clock synced to server · ±${Math.max(1, Math.round(syncError))} ms`
            : "Syncing clock to server…"}
        </span>
        <Link href="/methodology#precision" className="link-quiet inline-flex items-center gap-1 !no-underline hover:!underline">
          <Info size={12} /> Why nanoseconds?
        </Link>
      </div>
    </article>
  );
}
