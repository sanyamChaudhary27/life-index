"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import AgeClock from "./AgeClock";
import { DiscoveriesDeck } from "./Discoveries";
import LifeInNumbers from "./LifeInNumbers";
import Moments from "./Moments";
import PopulationPyramid from "./PopulationPyramid";
import RankJourneyChart from "./RankJourneyChart";
import Segmented from "./Segmented";
import { useServerClock } from "@/hooks/useServerClock";
import type { Discovery } from "@/lib/discovery-types";
import type { RankSnapshotData, RankVariantKey, VariantSnapshot } from "@/lib/snapshot";
import type { PublicMoment, PublicProfile, PublicSnapshotRow } from "@/lib/profile";
import type { Sex } from "@/lib/engine";
import { formatCompact, formatFixed, formatInt, formatShare } from "@/lib/format";
import { ArrowRight, Clock, Globe, Info, Shield, Users } from "../Icons";

interface Props {
  snapshot: RankSnapshotData;
  profile: PublicProfile;
  user: { displayName: string; email: string };
  snapshots: PublicSnapshotRow[];
  moments: PublicMoment[];
  minMomentDate: string;
  discoveries: Discovery[];
}

const DAY_MS = 86_400_000;

function tickVariant(v: VariantSnapshot, snapshotNow: number, nowMs: number): VariantSnapshot {
  const elapsedDays = Math.max(0, (nowMs - snapshotNow) / DAY_MS);
  if (elapsedDays <= 0 || elapsedDays > 1.5) return v;
  const older = Math.max(0, v.older - v.olderDeathsPerDay * elapsedDays);
  const total = v.total + v.netPerDay * elapsedDays;
  const younger = Math.max(0, total - 1 - older);
  const others = Math.max(1, total - 1);
  return {
    ...v,
    older,
    total,
    younger,
    seniorityRank: older + 1,
    youthRank: younger + 1,
    olderShare: older / others,
    youngerShare: younger / others,
  };
}

function agoLabel(sec: number): string {
  if (sec < 5) return "just now";
  if (sec < 60) return `${Math.floor(sec)} s ago`;
  return `${Math.floor(sec / 60)} min ago`;
}

function shortPlace(name: string): string {
  const overrides: Record<string, string> = {
    "United States of America": "United States",
    "Russian Federation": "Russia",
    "Republic of Korea": "South Korea",
    "Democratic People's Republic of Korea": "North Korea",
    "United Kingdom of Great Britain and Northern Ireland": "United Kingdom",
    "Iran (Islamic Republic of)": "Iran",
    "Viet Nam": "Vietnam",
    "Bolivia (Plurinational State of)": "Bolivia",
    "Venezuela (Bolivarian Republic of)": "Venezuela",
    "United Republic of Tanzania": "Tanzania",
    "Syrian Arab Republic": "Syria",
    "Republic of Moldova": "Moldova",
    "Lao People's Democratic Republic": "Laos",
    "State of Palestine": "Palestine",
    "China, Taiwan Province of China": "Taiwan",
    "China, Hong Kong SAR": "Hong Kong",
    "China, Macao SAR": "Macao",
    "Democratic Republic of the Congo": "DR Congo",
    "Türkiye": "Türkiye",
  };
  return overrides[name] ?? name;
}

export default function DashboardClient({
  snapshot: initialSnapshot,
  profile,
  user,
  snapshots,
  moments,
  minMomentDate,
  discoveries: initialDiscoveries,
}: Props) {
  const [snapshot, setSnapshot] = useState<RankSnapshotData>(initialSnapshot);
  const [discoveries, setDiscoveries] = useState<Discovery[]>(initialDiscoveries);
  const [scope, setScope] = useState<"world" | "country">("world");
  const [compare, setCompare] = useState<Sex>("total");
  const [nowTick, setNowTick] = useState<number>(initialSnapshot.now);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const clock = useServerClock(3);
  const lastFetchRef = useRef<number>(Date.now());
  const inFlightRef = useRef(false);

  // Ticking clock aligned to the server.
  useEffect(() => {
    const tick = () => setNowTick(Date.now() + clock.offsetMs);
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [clock.offsetMs]);

  const refresh = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setRefreshing(true);
    try {
      const res = await fetch("/api/rank/now", { cache: "no-store" });
      if (!res.ok) throw new Error("refresh failed");
      const data = (await res.json()) as { snapshot?: RankSnapshotData; discoveries?: Discovery[] };
      if (data.snapshot) {
        setSnapshot(data.snapshot);
        if (Array.isArray(data.discoveries) && data.discoveries.length > 0) setDiscoveries(data.discoveries);
        lastFetchRef.current = Date.now();
        setRefreshFailed(false);
      }
    } catch {
      setRefreshFailed(true);
    } finally {
      inFlightRef.current = false;
      setRefreshing(false);
    }
  }, []);

  // Refresh once a minute, and when the tab becomes visible again.
  useEffect(() => {
    const id = window.setInterval(() => {
      void refresh();
    }, 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastFetchRef.current > 45_000) {
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const variantKey = `${scope}_${compare}` as RankVariantKey;
  const variant = tickVariant(snapshot.variants[variantKey], snapshot.now, nowTick);

  const elapsedSec = Math.max(0, (nowTick - snapshot.now) / 1000);
  const live = snapshot.live;
  const worldPop = live.population + live.netPerSecond * elapsedSec;
  const birthsToday = live.birthsToday + live.birthsPerSecond * elapsedSec;
  const deathsToday = live.deathsToday + live.deathsPerSecond * elapsedSec;
  const netToday = live.netToday + live.netPerSecond * elapsedSec;

  const since = snapshot.sinceBirth;
  const birthsSince = since ? since.birthsSince + live.birthsPerSecond * elapsedSec : 0;
  const deathsSince = since ? since.deathsSince + live.deathsPerSecond * elapsedSec : 0;
  const popAtBirth = since ? since.populationAtBirth : 0;

  const firstName = (user.displayName || "friend").trim().split(/\s+/)[0];
  const place = shortPlace(profile.countryName);
  const placeLabel = place;
  const sexNoun = compare === "female" ? "women" : "men";
  const group =
    compare === "total" ? `people${scope === "country" ? ` in ${place}` : ""}` : `${sexNoun}${scope === "country" ? ` in ${place}` : " worldwide"}`;
  const peerNoun =
    compare === "total"
      ? scope === "world"
        ? "everyone else alive"
        : `everyone else in ${place}`
      : scope === "world"
        ? `all other ${sexNoun} alive`
        : `all other ${sexNoun} in ${place}`;

  const youngerShare = variant.younger / Math.max(1, variant.total - 1);
  const olderPct = (variant.older / Math.max(1, variant.older + variant.younger)) * 100;
  const youngerPct = 100 - olderPct;

  const youthRank = Math.round(variant.youthRank);
  const momentum = variant.olderDeathsPerDay;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 sm:pt-10">
      {/* Greeting */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Your life in time</p>
          <h1 className="mt-2.5 font-display text-[2.4rem] leading-[0.98] tracking-[-0.02em] text-cream sm:text-[3rem]">
            Here is your place, <em className="italic text-gradient-gold">{firstName}.</em>
          </h1>
          <p className="mt-2.5 text-[0.86rem] text-fog">
            {snapshot.birth.weekday}, {snapshot.birth.localDateLabel}
            {snapshot.birth.localTimeLabel ? ` at ${snapshot.birth.localTimeLabel}` : " (time unknown)"} ·{" "}
            {place} · {snapshot.birth.offsetLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip !border-mint/25 !bg-mint/[0.06] !text-mint">
            <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse-dot" />
            Live · updated {agoLabel(elapsedSec)}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="chip transition-colors hover:border-white/25 hover:text-cream disabled:opacity-60"
          >
            <Clock size={12} /> {refreshing ? "Refreshing…" : "Refresh now"}
          </button>
          {refreshFailed && (
            <span className="chip !border-gold/25 !text-gold-soft">Showing local drift · will retry</span>
          )}
        </div>
      </div>

      {/* Main grid */}
      <div className="mt-8 grid gap-4 xl:grid-cols-12">
        {/* ---------- Seniority rank ---------- */}
        <section className="card relative overflow-hidden p-6 sm:p-8 xl:col-span-8" aria-labelledby="rank-title">
          <div className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.17),transparent_65%)]" />
          <div className="pointer-events-none absolute right-8 top-8 hidden h-56 w-56 rounded-full border border-white/[0.05] sm:block" />
          <div className="pointer-events-none absolute right-20 top-20 hidden h-32 w-32 rounded-full border border-white/[0.06] sm:block" />

          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="eyebrow" id="rank-title">
                Seniority rank · {scope === "world" ? "World" : placeLabel} ·{" "}
                {compare === "total" ? "everyone" : compare === "female" ? "women" : "men"}
              </p>
              <p className="num mt-4 text-[2.15rem] font-semibold leading-[0.95] tracking-[-0.035em] text-cream sm:text-[3.2rem] xl:text-[3.6rem]">
                <span className="text-gradient-gold">#</span>
                {formatInt(variant.seniorityRank)}
              </p>
            </div>
            <div className="flex flex-col gap-2 lg:items-end">
              <Segmented<"world" | "country">
                ariaLabel="Choose population scope"
                value={scope}
                onChange={setScope}
                options={[
                  { value: "world", label: "World" },
                  { value: "country", label: placeLabel },
                ]}
              />
              <Segmented<Sex>
                ariaLabel="Compare with everyone, women or men"
                value={compare}
                onChange={setCompare}
                options={[
                  { value: "total", label: "Everyone" },
                  { value: "female", label: "Women" },
                  { value: "male", label: "Men" },
                ]}
              />
            </div>
          </div>

          <p className="relative mt-5 max-w-2xl text-[0.98rem] leading-relaxed text-cream/90">
            About <strong className="font-bold text-gold-soft">{formatInt(variant.older)}</strong> {group} alive right
            now are older than you. You are older than{" "}
            <strong className="font-bold text-mint">{formatShare(youngerShare)}</strong> of {peerNoun}.
          </p>

          {/* Split bar */}
          <div className="relative mt-6">
            <div className="relative flex h-3.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full bg-gradient-to-r from-[#7c511c] via-gold to-gold-soft transition-[width] duration-700"
                style={{ width: `${Math.max(0.4, olderPct)}%` }}
                title={`Older than you: ${formatInt(variant.older)}`}
              />
              <div className="relative z-10 h-full w-[3px] shrink-0 bg-cream" />
              <div
                className="h-full bg-gradient-to-r from-mint via-[#4fc7ad] to-[#2f8f86] transition-[width] duration-700"
                style={{ width: `${Math.max(0.4, youngerPct)}%` }}
                title={`Younger than you: ${formatInt(variant.younger)}`}
              />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[0.78rem] text-fog">
              <span>
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-gold" />
                Older than you · <span className="num text-cream">{formatInt(variant.older)}</span>
              </span>
              <span className="text-fog-dim">
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-cream" />
                you
              </span>
              <span>
                Younger than you · <span className="num text-cream">{formatInt(variant.younger)}</span>
                <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-mint" />
              </span>
            </div>
          </div>

          {/* Stats */}
          <div className="relative mt-7 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
              <p className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Older than you</p>
              <p className="num mt-1.5 text-[1.25rem] font-semibold text-cream">{formatInt(variant.older)}</p>
              <p className="mt-0.5 text-[0.74rem] text-fog-dim">born before you, alive right now</p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
              <p className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Younger than you</p>
              <p className="num mt-1.5 text-[1.25rem] font-semibold text-cream">{formatInt(variant.younger)}</p>
              <p className="mt-0.5 text-[0.74rem] text-fog-dim">born after you, alive right now</p>
            </div>
            <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] p-4">
              <p className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-gold-soft/80">Daily climb</p>
              <p className="num mt-1.5 text-[1.25rem] font-semibold text-gold-soft">
                {momentum >= 10 ? `+${formatInt(momentum)}` : `+${formatFixed(momentum, 1)}`}
              </p>
              <p className="mt-0.5 text-[0.74rem] text-fog">
                older people expected to pass each day — your rank climbs by about that much
              </p>
            </div>
          </div>

          {/* Footnotes/chips */}
          <div className="relative mt-5 flex flex-wrap items-center gap-2">
            <span
              className="chip"
              title="95% interval from not knowing where inside your recorded time window you were born. UN model error is additional."
            >
              <Clock size={12} className="text-gold" /> Timing margin ±{formatInt(variant.uncertainty95)} places (95%)
            </span>
            <span className="chip" title="If #1 were the youngest living person instead">
              <Users size={12} className="text-mint" /> Youth rank #{formatInt(youthRank)}
            </span>
            <Link href="/methodology#rank" className="link-quiet ml-auto inline-flex items-center gap-1 text-[0.78rem]">
              How this is computed <ArrowRight size={13} />
            </Link>
          </div>
        </section>

        {/* ---------- Age clock ---------- */}
        <div className="xl:col-span-4">
          <AgeClock birth={snapshot.birth} clock={clock} />
        </div>

        {/* ---------- Discoveries: dynamic "whoa" deck ---------- */}
        <DiscoveriesDeck discoveries={discoveries} />

        {/* ---------- Since you arrived ---------- */}
        <section className="card relative overflow-hidden p-6 sm:p-8 xl:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Since you arrived</p>
            <span className="chip">{new Date(snapshot.birth.utcMs).getUTCFullYear()}</span>
          </div>

          {since ? (
            <>
              <p className="num mt-4 text-[2rem] font-semibold leading-none text-cream sm:text-[2.4rem]">
                {formatInt(birthsSince)}
              </p>
              <p className="mt-2 max-w-sm text-[0.9rem] leading-relaxed text-fog">
                babies have been born around the world since your first breath — and{" "}
                <span className="num text-cream/90">{formatInt(deathsSince)}</span> people have died.
              </p>

              <div className="mt-6 space-y-4">
                <div>
                  <div className="flex items-baseline justify-between gap-3 text-[0.8rem] text-fog">
                    <span>World the day you arrived</span>
                    <span className="num text-cream">{formatInt(since.populationAtBirth)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-mint to-[#3bb5a0]"
                      style={{ width: `${(popAtBirth / worldPop) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between gap-3 text-[0.8rem] text-fog">
                    <span>World right now</span>
                    <span className="num text-cream">{formatInt(worldPop)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.05]">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-gold to-gold-soft" />
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
                  <p className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-fog-dim">World has grown</p>
                  <p className="num mt-1.5 text-[1.2rem] font-semibold text-gold-soft">
                    ×{(worldPop / popAtBirth).toFixed(2)}
                  </p>
                  <p className="mt-0.5 text-[0.74rem] text-fog-dim">
                    +{formatCompact(worldPop - popAtBirth)} more people
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
                  <p className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Net change since</p>
                  <p className="num mt-1.5 text-[1.2rem] font-semibold text-mint">
                    {birthsSince - deathsSince >= 0 ? "+" : "−"}
                    {formatCompact(Math.abs(birthsSince - deathsSince))}
                  </p>
                  <p className="mt-0.5 text-[0.74rem] text-fog-dim">births minus deaths worldwide</p>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-4">
              <p className="font-display text-[1.9rem] leading-tight text-cream">
                You arrived before <em className="italic text-gradient-gold">1950.</em>
              </p>
              <p className="mt-3 text-[0.9rem] leading-relaxed text-fog">
                The UN&apos;s single-age series begins in 1950, so the world on your birth day isn&apos;t in this
                model. Your rank today, your age and your rank trajectory since 1950 are all computed in full.
              </p>
            </div>
          )}
        </section>

        {/* ---------- World right now ---------- */}
        <section className="card relative overflow-hidden p-6 sm:p-8 xl:col-span-3">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(99,230,195,0.14),transparent_65%)]" />
          <div className="relative flex items-center justify-between gap-3">
            <p className="eyebrow">World right now</p>
            <Globe size={16} className="text-mint" />
          </div>
          <p className="num relative mt-4 text-[1.65rem] font-semibold leading-none tracking-[-0.03em] text-cream sm:text-[1.8rem] xl:text-[1.55rem] 2xl:text-[1.8rem]">
            {formatInt(worldPop)}
          </p>
          <p className="relative mt-2 text-[0.8rem] text-fog">
            people alive · <span className="text-cream/90">{live.year}</span> UN projection
          </p>

          <div className="relative mt-6 space-y-3.5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
              <span className="flex items-center gap-2 text-[0.8rem] text-fog">
                <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Births today
              </span>
              <span className="num text-[0.95rem] font-semibold text-cream">{formatInt(birthsToday)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
              <span className="flex items-center gap-2 text-[0.8rem] text-fog">
                <span className="h-1.5 w-1.5 rounded-full bg-rose" /> Deaths today
              </span>
              <span className="num text-[0.95rem] font-semibold text-cream">{formatInt(deathsToday)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-gold/20 bg-gold/[0.05] px-3.5 py-3">
              <span className="flex items-center gap-2 text-[0.8rem] text-fog">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Net growth
              </span>
              <span className="num text-[0.95rem] font-semibold text-gold-soft">+{formatInt(Math.max(0, netToday))}</span>
            </div>
          </div>

          <p className="relative mt-5 text-[0.72rem] leading-relaxed text-fog-dim">
            Today is counted in UTC. Flows tick at {live.birthsPerSecond.toFixed(2)} births and{" "}
            {live.deathsPerSecond.toFixed(2)} deaths per second.
          </p>
        </section>

        {/* ---------- Precision & proof ---------- */}
        <section className="card relative overflow-hidden p-6 sm:p-8 xl:col-span-4">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Precision &amp; proof</p>
            <Shield size={16} className="text-gold-soft" />
          </div>
          <h2 className="mt-2.5 text-[1.15rem] font-bold tracking-tight text-cream">How exact is your place?</h2>

          <div className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
              <span className="text-[0.8rem] text-fog">Birth record</span>
              <span className="text-right text-[0.8rem] font-semibold text-cream">
                {snapshot.birth.precision === "minute" ? "To the minute · ±30 s" : "Date only · ±12 h"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
              <span className="text-[0.8rem] text-fog">Timing margin</span>
              <span className="num text-right text-[0.82rem] font-semibold text-gold-soft">
                ±{formatInt(snapshot.variants.world_total.uncertainty95)} places
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
              <span className="text-[0.8rem] text-fog">Clock sync</span>
              <span className="text-right text-[0.8rem] font-semibold text-cream">
                {clock.ready ? `±${Math.max(1, Math.round(clock.rttMs / 2))} ms to server` : "syncing…"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
              <span className="text-[0.8rem] text-fog">Population model</span>
              <span className="text-right text-[0.8rem] font-semibold text-cream">UN WPP 2024 · medium</span>
            </div>
          </div>

          <p className="mt-4 flex items-start gap-2 text-[0.74rem] leading-relaxed text-fog-dim">
            <Info size={13} className="mt-0.5 shrink-0 text-fog" />
            {snapshot.birth.precision === "minute" ? (
              <>
                A recorded minute is the best precision any civil record offers. UN model uncertainty comes on top of
                the timing margin above.
              </>
            ) : (
              <>
                Without a birth time we place you at 00:00 in your birth zone, which widens the timing margin.{" "}
                <Link href="/app/account" className="link-quiet">
                  Add your time
                </Link>{" "}
                if you find it on a hospital record or ask your family — even an approximate hour helps.
              </>
            )}
          </p>

          <Link
            href="/app/account"
            className="mt-4 inline-flex items-center gap-1.5 text-[0.8rem] font-bold text-gold-soft transition-colors hover:text-gold"
          >
            Manage birth details <ArrowRight size={14} />
          </Link>
        </section>

        {/* ---------- Rank journey ---------- */}
        <div className="xl:col-span-7">
          <RankJourneyChart points={snapshot.trajectory} rankAtBirth={snapshot.rankAtBirth} />
        </div>

        {/* ---------- Pyramid ---------- */}
        <div className="xl:col-span-5">
          <PopulationPyramid
            pyramid={snapshot.pyramid}
            year={live.year}
            cohortLabel={snapshot.cohort.label}
          />
        </div>

        {/* ---------- Life in numbers ---------- */}
        <div className="xl:col-span-12">
          <LifeInNumbers facts={snapshot.facts} birth={snapshot.birth} />
        </div>

        {/* ---------- Tracked journey ---------- */}
        <section className="card relative overflow-hidden p-6 sm:p-8 xl:col-span-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Tracked journey</p>
              <h2 className="mt-2 text-[1.25rem] font-bold tracking-tight text-cream">
                Your place, one day at a time
              </h2>
            </div>
            <span className="chip">
              {snapshots.length} {snapshots.length === 1 ? "day" : "days"} recorded
            </span>
          </div>

          {snapshots.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-[0.86rem]">
                <thead>
                  <tr className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-fog-dim">
                    <th className="pb-3 pr-4 font-bold">Day</th>
                    <th className="pb-3 pr-4 font-bold">Seniority rank</th>
                    <th className="pb-3 pr-4 font-bold">Older than you</th>
                    <th className="pb-3 pr-4 font-bold">World population</th>
                    <th className="pb-3 text-right font-bold">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshots.map((row, i) => {
                    const prev = snapshots[i + 1];
                    const prevRow = prev ?? null;
                    const improved = prevRow ? prevRow.seniorityRank - row.seniorityRank : null;
                    return (
                      <tr key={row.day} className="border-t border-white/[0.06]">
                        <td className="py-3 pr-4 font-semibold text-cream">
                          {new Date(`${row.day}T12:00:00Z`).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "UTC",
                          })}
                          {i === 0 && (
                            <span className="ml-2 rounded-full bg-mint/10 px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.12em] text-mint">
                              today
                            </span>
                          )}
                        </td>
                        <td className="num py-3 pr-4 text-cream">#{formatInt(row.seniorityRank)}</td>
                        <td className="num py-3 pr-4 text-fog">{formatInt(row.older)}</td>
                        <td className="num py-3 pr-4 text-fog">{formatInt(row.worldPopulation)}</td>
                        <td className="num py-3 text-right font-semibold">
                          {improved === null ? (
                            <span className="text-fog-dim">—</span>
                          ) : improved > 0 ? (
                            <span className="text-mint">↑ {formatInt(improved)} places</span>
                          ) : improved < 0 ? (
                            <span className="text-rose">↓ {formatInt(Math.abs(improved))} places</span>
                          ) : (
                            <span className="text-fog-dim">no change</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 text-[0.76rem] leading-relaxed text-fog-dim">
            {snapshots.length <= 1
              ? "One snapshot is saved each day you visit. Come back tomorrow and your climb will get its first tracked step."
              : "One snapshot is saved each local day you visit. Change compares each day with the one before it."}
          </p>
        </section>

        {/* ---------- Saved moments ---------- */}
        <Moments initialMoments={moments} profile={profile} minMomentDate={minMomentDate} />
      </div>

      {/* Footer note */}
      <div className="mt-10 flex flex-col gap-2 border-t border-white/[0.06] pt-6 text-[0.74rem] text-fog-dim sm:flex-row sm:items-center sm:justify-between">
        <p>
          Model {snapshot.meta.modelVersion} · {snapshot.meta.sourceLabel} · ranks are statistical estimates, not civil
          records.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/methodology" className="link-quiet">
            Methodology
          </Link>
          <Link href="/app/explore" className="link-quiet">
            What-if studio
          </Link>
          <Link href="/app/account" className="link-quiet">
            Account &amp; data
          </Link>
        </div>
      </div>
    </div>
  );
}
