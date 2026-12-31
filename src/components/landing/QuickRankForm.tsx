"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import BirthInputs, { EMPTY_BIRTH_VALUES, toBirthPayload, type BirthValues } from "../BirthInputs";
import { Alert, ArrowRight, Check, Clock, Loader } from "../Icons";
import { DiscoverySpotlight } from "../app/Discoveries";
import type { CountryOption } from "@/lib/location-types";
import type { Discovery } from "@/lib/discovery-types";
import type { RankSnapshotData } from "@/lib/snapshot";
import { formatInt, formatShare } from "@/lib/format";

export function RankSplitBar({
  olderShare,
  youngerShare,
  height = "h-2.5",
}: {
  olderShare: number;
  youngerShare: number;
  height?: string;
}) {
  const total = olderShare + youngerShare || 1;
  const olderPct = (olderShare / total) * 100;
  const youngerPct = (youngerShare / total) * 100;
  return (
    <div className={`relative flex w-full overflow-hidden rounded-full bg-white/[0.06] ${height}`}>
      <div
        className="h-full bg-gradient-to-r from-[#8a5a1f] via-gold to-gold-soft"
        style={{ width: `${Math.max(0.4, olderPct)}%` }}
      />
      <div className="relative h-full w-[3px] shrink-0 bg-cream" />
      <div
        className="h-full bg-gradient-to-r from-mint via-[#4fc7ad] to-[#2f8f86]"
        style={{ width: `${Math.max(0.4, youngerPct)}%` }}
      />
    </div>
  );
}

export default function QuickRankForm({ countries }: { countries: CountryOption[] }) {
  const [values, setValues] = useState<BirthValues>(EMPTY_BIRTH_VALUES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RankSnapshotData | null>(null);
  const [discoveries, setDiscoveries] = useState<Discovery[]>([]);
  const resultRef = useRef<HTMLDivElement>(null);

  function patch(p: Partial<BirthValues>) {
    setValues((v) => ({ ...v, ...p }));
    if (error) setError(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (!values.birthDate) {
      setError("Enter your date of birth to see your place.");
      return;
    }
    if (!values.countryId) {
      setError("Choose your country of birth.");
      return;
    }
    if (!values.timeZone) {
      setError("Choose the time zone of your birthplace (it fixes the exact instant).");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/rank/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...toBirthPayload(values), includeTrajectory: false }),
      });
      const data = (await res.json()) as { snapshot?: RankSnapshotData; discoveries?: Discovery[]; error?: string };
      if (!res.ok || !data.snapshot) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setResult(data.snapshot);
      setDiscoveries(Array.isArray(data.discoveries) ? data.discoveries : []);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 80);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const v = result?.variants.world_total;
  const olderShare = v ? v.older / Math.max(1, v.total - 1) : 0;
  const youngerShare = v ? v.younger / Math.max(1, v.total - 1) : 0;

  return (
    <div id="find" className="scroll-mt-28">
      <form onSubmit={onSubmit} className="card p-5 sm:p-6" noValidate>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="font-display text-[1.55rem] leading-tight text-cream">Find your place</p>
            <p className="mt-1 text-[0.82rem] leading-snug text-fog">
              Free, no account needed for a first look. Takes half a minute.
            </p>
          </div>
          <span className="chip hidden sm:inline-flex">
            <Clock size={12} className="text-gold" /> ~30 s
          </span>
        </div>

        <BirthInputs
          value={values}
          onChange={patch}
          countries={countries}
          autoDetectTimeZone
          disabled={loading}
          idPrefix="quick"
        />

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-3 text-sm text-[#ffd3d9]"
          >
            <Alert size={17} className="mt-0.5 shrink-0 text-rose" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" className="btn btn-primary w-full sm:w-auto sm:!px-7" disabled={loading}>
            {loading ? (
              <>
                <Loader size={16} /> Counting 8.3 billion people…
              </>
            ) : (
              <>
                Reveal my place <ArrowRight size={17} />
              </>
            )}
          </button>
          <p className="text-[0.74rem] leading-snug text-fog-dim">
            We never sell your data. Your birth details stay private.
          </p>
        </div>
      </form>

      {result && v && (
        <div
          ref={resultRef}
          className="card relative mt-5 overflow-hidden p-5 animate-fade-up sm:p-7"
          aria-live="polite"
        >
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.2),transparent_65%)]" />

          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow">Your place among everyone alive</p>
            <span className="chip !border-mint/25 !bg-mint/[0.07] !text-mint">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" /> World · everyone
            </span>
          </div>

          <div className="relative mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
            <p className="num text-[2.1rem] font-semibold leading-none text-cream sm:text-[3rem]">
              <span className="text-gold">#</span>
              {formatInt(v.seniorityRank)}
            </p>
            <p className="pb-1 text-sm text-fog sm:pb-2">
              most senior living person is <span className="text-cream">#1</span>
            </p>
          </div>

          <p className="relative mt-4 max-w-xl text-[0.95rem] leading-relaxed text-cream/90">
            About <strong className="font-bold text-gold-soft">{formatInt(v.older)}</strong> people alive right now
            are older than you. You are older than{" "}
            <strong className="font-bold text-mint">{formatShare(youngerShare)}</strong> of everyone else on Earth.
          </p>

          <div className="relative mt-5">
            <RankSplitBar olderShare={olderShare} youngerShare={youngerShare} height="h-3" />
            <div className="mt-2.5 flex items-center justify-between text-[0.76rem] text-fog">
              <span>
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-gold" />
                Older · {formatInt(v.older)}
              </span>
              <span>
                Younger · {formatInt(v.younger)}
                <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-mint" />
              </span>
            </div>
          </div>

          <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Alive for</p>
              <p className="num mt-1.5 text-lg font-semibold text-cream">
                {formatInt(result.facts.daysAlive)} <span className="text-sm font-normal text-fog">days</span>
              </p>
              <p className="mt-0.5 text-[0.74rem] text-fog-dim">about {result.facts.ageYears.toFixed(1)} years</p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Timing margin</p>
              <p className="num mt-1.5 text-lg font-semibold text-cream">
                ±{formatInt(v.uncertainty95)} <span className="text-sm font-normal text-fog">places</span>
              </p>
              <p className="mt-0.5 text-[0.74rem] text-fog-dim">
                {result.birth.precision === "minute"
                  ? "from a minute-level birth time (95%)"
                  : "from a date-only birth time (95%)"}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-fog-dim">People younger</p>
              <p className="num mt-1.5 text-lg font-semibold text-cream">
                {formatInt(v.younger)}
              </p>
              <p className="mt-0.5 text-[0.74rem] text-fog-dim">of {formatInt(v.total)} alive</p>
            </div>
          </div>

          {result.birth.precision === "day" && (
            <p className="relative mt-4 rounded-2xl border border-gold/20 bg-gold/[0.06] px-4 py-3 text-[0.8rem] leading-relaxed text-gold-soft/90">
              You didn&apos;t give a time, so we placed you at 00:00 in your birth time zone. The true instant could be
              up to 12 hours later, which is why the timing margin spans about {formatInt(v.uncertainty95 * 2)} places.
            </p>
          )}

          {discoveries.length > 0 && (
            <div className="relative mt-6 border-t border-white/[0.07] pt-5">
              <DiscoverySpotlight
                discoveries={discoveries}
                limit={3}
                id="quick-discoveries"
                eyebrow="Three things that will surprise you"
                title="Wait — really?"
                intro="Computed for your birth moment from the same UN model. A whole deck of these is waiting inside your dashboard."
                columnsClass="grid-cols-1 gap-2.5"
              />
            </div>
          )}

          <div className="relative mt-6 flex flex-col gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-[0.82rem] leading-relaxed text-fog">
              Want the full picture? Save your place to unlock your live dashboard, rank journey, what-if studio and
              daily tracking.
            </p>
            <Link href="/register" className="btn btn-primary shrink-0">
              Save my place <ArrowRight size={16} />
            </Link>
          </div>

          <p className="relative mt-4 flex items-start gap-1.5 text-[0.72rem] leading-relaxed text-fog-dim">
            <Check size={13} className="mt-[3px] shrink-0 text-mint" />
            Estimate from UN World Population Prospects 2024 (single-age, 1 July anchors), computed at{" "}
            {new Date(result.now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC.
            Model uncertainty from UN estimates comes on top of the timing margin.{" "}
            <Link href="/methodology" className="link-quiet ml-1">
              How this works
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
