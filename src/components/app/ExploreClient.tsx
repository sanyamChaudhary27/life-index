"use client";

import { useRef, useState } from "react";
import BirthInputs, { toBirthPayload, type BirthValues } from "../BirthInputs";
import {
  Alert,
  ArrowRight,
  Check,
  Clock,
  Compass,
  Globe,
  Info,
  Loader,
  Sparkle,
  Users,
} from "../Icons";
import { RankSplitBar } from "../landing/QuickRankForm";
import { DiscoverySpotlight } from "./Discoveries";
import YearLandscape from "./YearLandscape";
import { formatCompact, formatInt, formatShare, formatSigned } from "@/lib/format";
import type { Discovery } from "@/lib/discovery-types";
import type { CountryOption } from "@/lib/location-types";
import type { Sex } from "@/lib/engine";
import type { PublicProfile } from "@/lib/profile";
import type { RankSnapshotData, RankVariantKey } from "@/lib/snapshot";

const VARIANT_META: { key: RankVariantKey; scope: "world" | "country"; sex: Sex }[] = [
  { key: "world_total", scope: "world", sex: "total" },
  { key: "world_female", scope: "world", sex: "female" },
  { key: "world_male", scope: "world", sex: "male" },
  { key: "country_total", scope: "country", sex: "total" },
  { key: "country_female", scope: "country", sex: "female" },
  { key: "country_male", scope: "country", sex: "male" },
];

const SEX_LABEL: Record<Sex, string> = { total: "Everyone", female: "Women", male: "Men" };

function variantKey(sex: Sex): RankVariantKey {
  return (`world_${sex}` as RankVariantKey);
}

function toDateString(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function todayLocal(): string {
  const now = new Date();
  return toDateString(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** Shift a YYYY-MM-DD date by whole years or days without timezone drift. */
function shiftDate(dateStr: string, opts: { years?: number; days?: number }): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  let ny = y + (opts.years ?? 0);
  let nm = m;
  let nd = d;
  if (opts.years) {
    nd = Math.min(d, daysInMonth(ny, nm));
  }
  if (opts.days) {
    const t = Date.UTC(ny, nm - 1, nd) + opts.days * 86_400_000;
    const dt = new Date(t);
    ny = dt.getUTCFullYear();
    nm = dt.getUTCMonth() + 1;
    nd = dt.getUTCDate();
  }
  return toDateString(ny, nm, nd);
}

function shiftDateHour(dateStr: string, timeStr: string, deltaMinutes: number): { date: string; time: string } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(timeStr);
  if (!match) return null;
  let total = Number(match[1]) * 60 + Number(match[2]) + deltaMinutes;
  const dayShift = Math.floor(total / 1440);
  total = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  const date = shiftDate(dateStr, { days: dayShift });
  return { date, time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` };
}

function baselineKeyOf(profile: PublicProfile): string {
  return JSON.stringify({
    birthDate: profile.birthDate,
    birthTime: profile.birthTime ?? null,
    timeZone: profile.timeZone,
    countryId: profile.countryId,
    sex: profile.sex,
  });
}

export default function ExploreClient({
  baseline,
  baselineDiscoveries,
  profile,
  countries,
  currentYear,
  worldId,
}: {
  baseline: RankSnapshotData;
  baselineDiscoveries: Discovery[];
  profile: PublicProfile;
  countries: CountryOption[];
  currentYear: number;
  worldId: number;
}) {
  const [values, setValues] = useState<BirthValues>({
    birthDate: profile.birthDate,
    birthTime: profile.birthTime ?? null,
    timeZone: profile.timeZone,
    countryId: profile.countryId,
    sex: profile.sex,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RankSnapshotData | null>(baseline);
  const [discoveries, setDiscoveries] = useState<Discovery[]>(baselineDiscoveries);
  const [ranAsBaseline, setRanAsBaseline] = useState(true);
  const [shiftNote, setShiftNote] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const baselineKey = baselineKeyOf(profile);

  const realWorld = baseline.variants.world_total;
  const realCountry = baseline.variants.country_total;
  const profileCountryName = profile.countryName;

  function patch(p: Partial<BirthValues>) {
    setValues((v) => ({ ...v, ...p }));
    if (error) setError(null);
    if (shiftNote) setShiftNote(null);
  }

  async function runWith(next: BirthValues) {
    if (loading) return;
    setError(null);
    if (!next.birthDate) {
      setError("Enter a date of birth for the version of you to imagine.");
      return;
    }
    if (!next.countryId) {
      setError("Choose a country of birth.");
      return;
    }
    if (!next.timeZone) {
      setError("Choose the time zone at that birthplace.");
      return;
    }
    const payload = toBirthPayload(next);
    if (JSON.stringify(payload) === baselineKey) {
      setResult(baseline);
      setDiscoveries(baselineDiscoveries);
      setRanAsBaseline(true);
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/rank/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, includeTrajectory: false }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        snapshot?: RankSnapshotData;
        discoveries?: Discovery[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.snapshot) {
        setError(data.error ?? "We couldn't compute that scenario. Please check the details and try again.");
        return;
      }
      setResult(data.snapshot);
      setDiscoveries(Array.isArray(data.discoveries) ? data.discoveries : []);
      setRanAsBaseline(false);
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runWith(values);
  }

  function resetToMe() {
    const next: BirthValues = {
      birthDate: profile.birthDate,
      birthTime: profile.birthTime ?? null,
      timeZone: profile.timeZone,
      countryId: profile.countryId,
      sex: profile.sex,
    };
    setValues(next);
    setError(null);
    setShiftNote(null);
    setResult(baseline);
    setDiscoveries(baselineDiscoveries);
    setRanAsBaseline(true);
  }

  function tryShift(kind: "year-1" | "year+1" | "hour-1" | "hour+1") {
    if (loading || !values.birthDate) return;
    const today = todayLocal();
    let next: BirthValues = { ...values };
    let note = "";
    if (kind === "year-1" || kind === "year+1") {
      const delta = kind === "year-1" ? -1 : 1;
      const date = shiftDate(values.birthDate, { years: delta });
      if (date < "1900-01-01") {
        setError("Our model starts in 1900, so we can't look earlier than that.");
        return;
      }
      if (date > today) {
        setError("That would put your birth in the future — not even a what-if can do that.");
        return;
      }
      next = { ...values, birthDate: date };
      note = delta < 0 ? "Born one year earlier" : "Born one year later";
    } else {
      if (!values.birthTime) {
        setError("Add a time of birth first to shift by an hour.");
        return;
      }
      const shifted = shiftDateHour(values.birthDate, values.birthTime, kind === "hour-1" ? -60 : 60);
      if (!shifted) return;
      if (shifted.date < "1900-01-01") {
        setError("Our model starts in 1900, so we can't look earlier than that.");
        return;
      }
      if (shifted.date > today) {
        setError("That would put your birth in the future — not even a what-if can do that.");
        return;
      }
      next = { ...values, birthDate: shifted.date, birthTime: shifted.time };
      note = kind === "hour-1" ? "Born one hour earlier" : "Born one hour later";
    }
    setValues(next);
    setShiftNote(note);
    void runWith(next);
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8 sm:pt-10">
      {/* Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="eyebrow">Explore · What-if studio</p>
          <h1 className="mt-2.5 font-display text-[2.4rem] leading-[0.98] tracking-[-0.02em] text-cream sm:text-[3.2rem]">
            Born a minute later. A year earlier.{" "}
            <em className="italic text-gradient-gold">Somewhere else entirely.</em>
          </h1>
          <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-fog">
            Your place among everyone alive is mostly a function of <em>when</em> you arrived — more than where.
            Change any detail below and see how the world would stack up against that version of you, today.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="chip">
            <Compass size={12} className="text-gold" /> Nothing is saved
          </span>
          <span className="chip">
            <Globe size={12} className="text-sky" /> {(baseline.live.population / 1e9).toFixed(1)} billion people, fixed at
            today
          </span>
        </div>
      </div>

      {/* Studio */}
      <div className="mt-8 grid gap-4 lg:grid-cols-12">
        {/* Form */}
        <section className="card relative overflow-hidden p-6 sm:p-7 lg:col-span-5">
          <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(134,210,255,0.12),transparent_65%)]" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">The experiment</p>
                <h2 className="mt-2 font-display text-[1.8rem] leading-none text-cream">Another version of you</h2>
              </div>
              <button
                type="button"
                onClick={resetToMe}
                className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[0.75rem] font-bold text-fog transition-colors hover:border-white/20 hover:text-cream"
                disabled={loading}
              >
                Reset to me
              </button>
            </div>

            <form onSubmit={onSubmit} className="mt-6" noValidate>
              <BirthInputs
                value={values}
                onChange={patch}
                countries={countries}
                disabled={loading}
                idPrefix="whatif"
              />

              {/* Quick nudges */}
              <div className="mt-6">
                <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Quick nudges</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(
                    [
                      { kind: "year-1", label: "1 year earlier" },
                      { kind: "year+1", label: "1 year later" },
                      { kind: "hour-1", label: "1 hour earlier", needsTime: true },
                      { kind: "hour+1", label: "1 hour later", needsTime: true },
                    ] as const
                  ).map((s) => {
                    const needsTime = "needsTime" in s;
                    const disabled = loading || (needsTime && !values.birthTime);
                    return (
                      <button
                        key={s.kind}
                        type="button"
                        onClick={() => tryShift(s.kind)}
                        disabled={disabled}
                        title={needsTime && !values.birthTime ? "Add a time of birth to use hour nudges" : undefined}
                        className="rounded-full border border-white/10 bg-white/[0.035] px-3.5 py-1.5 text-[0.78rem] font-semibold text-cream/90 transition-all hover:border-gold/35 hover:bg-gold/[0.07] hover:text-gold-soft disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                {shiftNote && <p className="mt-2 text-[0.74rem] text-fog-dim">{shiftNote} — run below or nudge again.</p>}
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-3 text-sm text-[#ffd3d9]"
                >
                  <Alert size={17} className="mt-0.5 shrink-0 text-rose" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[0.74rem] leading-relaxed text-fog-dim">
                  We keep today&apos;s world exactly as it is and only change the moment and place of your birth.
                </p>
                <button type="submit" className="btn btn-primary shrink-0 !px-6" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader size={16} /> Computing…
                    </>
                  ) : (
                    <>
                      <Sparkle size={16} /> Run this scenario
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Result */}
        <div ref={resultRef} className="lg:col-span-7">
          {result ? (
            <ScenarioResult
              result={result}
              baseline={baseline}
              ranAsBaseline={ranAsBaseline}
              discoveries={discoveries}
            />
          ) : (
            <Placeholder baseline={baseline} profileCountryName={profileCountryName} realWorld={realWorld.seniorityRank} realCountry={realCountry.seniorityRank} />
          )}
        </div>
      </div>

      {/* Year landscape */}
      <YearLandscape
        countries={countries}
        worldId={worldId}
        defaultCountryId={profile.countryId}
        defaultYear={Math.min(currentYear, Math.max(1900, Number(profile.birthDate.slice(0, 4))))}
        currentYear={currentYear}
        realCountryName={profileCountryName}
      />
    </div>
  );
}

function Placeholder({
  baseline,
  profileCountryName,
  realWorld,
  realCountry,
}: {
  baseline: RankSnapshotData;
  profileCountryName: string;
  realWorld: number;
  realCountry: number;
}) {
  return (
    <section className="card relative flex h-full flex-col overflow-hidden p-6 sm:p-8">
      <div className="dotted-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative">
        <p className="eyebrow">Your real place, for reference</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] p-4">
            <p className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-gold-soft/80">In the world</p>
            <p className="num mt-2 text-[1.7rem] font-extrabold leading-none text-cream">#{formatInt(realWorld)}</p>
            <p className="mt-2 text-[0.78rem] text-fog">
              About <span className="font-semibold text-cream">{formatInt(baseline.variants.world_total.older)}</span> people
              alive now are older than you.
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-black/25 p-4">
            <p className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-fog-dim">In {profileCountryName}</p>
            <p className="num mt-2 text-[1.7rem] font-extrabold leading-none text-cream">#{formatInt(realCountry)}</p>
            <p className="mt-2 text-[0.78rem] text-fog">
              About <span className="font-semibold text-cream">{formatInt(baseline.variants.country_total.older)}</span> people
              alive there now are older than you.
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-6 flex flex-col items-start gap-4 rounded-2xl border border-dashed border-white/15 bg-black/25 p-5 sm:flex-row sm:items-center">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold/25 bg-gold/[0.08] text-gold">
          <Compass size={22} />
        </span>
        <div>
          <p className="text-[0.98rem] font-bold text-cream">Your result will appear here</p>
          <p className="mt-1 text-[0.86rem] leading-relaxed text-fog">
            Tweak the date, minute, time zone, country or comparison group on the left — or press a quick nudge — and
            we&apos;ll show that version of you against today&apos;s {formatCompact(baseline.live.population, 1)} people.
          </p>
        </div>
      </div>
    </section>
  );
}

function ScenarioResult({
  result,
  baseline,
  ranAsBaseline,
  discoveries,
}: {
  result: RankSnapshotData;
  baseline: RankSnapshotData;
  ranAsBaseline: boolean;
  discoveries: Discovery[];
}) {
  const sex = result.birth.sex;
  const world = result.variants.world_total;
  const countryTotal = result.variants.country_total;
  const compKey = variantKey(sex);
  const compVariant = result.variants[compKey];
  const baselineComp = baseline.variants[compKey];
  const delta = compVariant.seniorityRank - baselineComp.seniorityRank;
  const scenarioLabel = `${result.birth.localDateLabel}${
    result.birth.localTimeLabel ? ` at ${result.birth.localTimeLabel}` : " · time unknown"
  } · ${result.birth.countryName}`;

  return (
    <section className="card relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.16),transparent_65%)]" />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow">Scenario</span>
          {ranAsBaseline ? (
            <span className="chip !border-mint/30 !bg-mint/[0.07] !text-mint">
              <Check size={12} /> Your real details
            </span>
          ) : (
            <span className="chip">
              <Sparkle size={12} className="text-gold" /> What if
            </span>
          )}
        </div>
        <p className="mt-2 text-[0.92rem] font-semibold text-cream">{scenarioLabel}</p>
        <p className="mt-0.5 text-[0.78rem] text-fog-dim">
          {result.birth.timeZone} ({result.birth.offsetLabel}) · compared with {SEX_LABEL[sex].toLowerCase()}
        </p>

        {ranAsBaseline && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-mint/25 bg-mint/[0.06] px-4 py-3 text-[0.84rem] text-[#c9f7eb]">
            <Check size={17} className="mt-0.5 shrink-0 text-mint" />
            <span>
              That&apos;s exactly your real birth details — nothing changed, so this is your actual place in the world
              today.
            </span>
          </div>
        )}

        {/* World rank hero */}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="text-[0.74rem] font-bold uppercase tracking-[0.16em] text-fog-dim">
              Seniority rank · in the world
            </p>
            <p className="num mt-2 text-[2.5rem] font-extrabold leading-none text-gradient-gold sm:text-[3.1rem]">
              #{formatInt(world.seniorityRank)}
            </p>
            <p className="mt-2.5 max-w-md text-[0.9rem] leading-relaxed text-fog">
              About <span className="font-bold text-cream">{formatInt(world.older)}</span> people alive right now would
              be older than this version of you — out of {formatCompact(world.total, 2)}.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <span className="chip">
              <Clock size={12} className="text-gold" /> Timing margin ±{formatInt(compVariant.uncertainty95)} places
            </span>
            <span className="chip">
              <Users size={12} className="text-sky" /> Age now {(result.birth.ageYears).toFixed(1)} yrs
            </span>
          </div>
        </div>

        {/* Split bar */}
        <div className="mt-6">
          <RankSplitBar olderShare={world.olderShare} youngerShare={world.youngerShare} />
          <div className="mt-2 flex items-center justify-between text-[0.76rem]">
            <span className="font-semibold text-gold-soft">{formatShare(world.olderShare)} older than you</span>
            <span className="font-semibold text-mint">{formatShare(world.youngerShare)} younger than you</span>
          </div>
        </div>

        {/* Country + comparison summary */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-black/25 p-4">
            <p className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-fog-dim">
              In {result.birth.countryName} · Everyone
            </p>
            <p className="num mt-2 text-[1.5rem] font-extrabold leading-none text-cream">
              #{formatInt(countryTotal.seniorityRank)}
            </p>
            <p className="mt-2 text-[0.78rem] leading-relaxed text-fog">
              About {formatInt(countryTotal.older)} people in {result.birth.countryName} would be older — out of{" "}
              {formatCompact(countryTotal.total, 2)}.
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-black/25 p-4">
            <p className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-fog-dim">
              Among {SEX_LABEL[sex].toLowerCase()} worldwide
            </p>
            <p className="num mt-2 text-[1.5rem] font-extrabold leading-none text-cream">
              #{formatInt(compVariant.seniorityRank)}
            </p>
            <p className="mt-2 text-[0.78rem] leading-relaxed text-fog">
              A youth rank of #{formatInt(compVariant.youthRank)} from the other end — {formatShare(compVariant.olderShare)}{" "}
              older, {formatShare(compVariant.youngerShare)} younger.
            </p>
          </div>
        </div>

        {/* Delta vs real you */}
        <div
          className={`mt-4 rounded-2xl border p-4 ${
            delta === 0
              ? "border-white/[0.08] bg-black/25"
              : delta > 0
                ? "border-sky/25 bg-sky/[0.05]"
                : "border-gold/25 bg-gold/[0.06]"
          }`}
        >
          <p className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-fog-dim">
            Versus the real you · {SEX_LABEL[sex].toLowerCase()} worldwide
          </p>
          {delta === 0 ? (
            <p className="mt-2 text-[0.88rem] leading-relaxed text-fog">
              Your rank in this comparison group wouldn&apos;t move a single place.
              {sex === "total"
                ? " Try a different year, minute, time zone or country."
                : " Changing your comparison group is what moved the other numbers — try a different year, minute or place too."}
            </p>
          ) : (
            <p className="mt-2 text-[0.9rem] leading-relaxed text-cream/90">
              <span className={`num mr-1.5 text-[1.15rem] font-extrabold ${delta > 0 ? "text-sky" : "text-gold-soft"}`}>
                {formatSigned(delta)}
              </span>
              {delta > 0 ? (
                <>
                  more people would be older than you. You&apos;d stand{" "}
                  <span className="font-bold text-cream">{formatInt(delta)} places later</span> in line — a little
                  younger in the story of us.
                </>
              ) : (
                <>
                  fewer people would be older than you. You&apos;d stand{" "}
                  <span className="font-bold text-cream">{formatInt(Math.abs(delta))} places earlier</span> in line — a
                  little more senior in the story of us.
                </>
              )}
            </p>
          )}
        </div>

        {/* All six variants */}
        <div className="mt-6">
          <p className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-fog-dim">
            Every angle · {result.birth.countryName} &amp; the world
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {VARIANT_META.map(({ key, scope, sex: vsex }) => {
              const v = result.variants[key];
              const active = key === compKey;
              return (
                <div
                  key={key}
                  className={`rounded-xl border px-3.5 py-3 transition-colors ${
                    active ? "border-gold/40 bg-gold/[0.07]" : "border-white/[0.07] bg-black/20"
                  }`}
                >
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-fog-dim">
                    {scope === "world" ? "World" : result.birth.countryName} · {SEX_LABEL[vsex]}
                  </p>
                  <p className="num mt-1.5 text-[1.08rem] font-extrabold leading-none text-cream">
                    #{formatInt(v.seniorityRank)}
                  </p>
                  <p className="mt-1.5 text-[0.7rem] text-fog">
                    {formatShare(v.olderShare)} older · {formatCompact(v.total, 2)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {discoveries.length > 0 && (
          <div className="mt-6 border-t border-white/[0.07] pt-5">
            <DiscoverySpotlight
              discoveries={discoveries}
              limit={4}
              id="whatif-discoveries"
              eyebrow="What this version of you would discover"
              title="A few things that would be true"
              intro="Every scenario gets its own dynamic findings — run another and watch them change."
              columnsClass="sm:grid-cols-2"
            />
          </div>
        )}

        <p className="mt-5 flex items-start gap-2 text-[0.74rem] leading-relaxed text-fog-dim">
          <Info size={13} className="mt-0.5 shrink-0 text-fog" />
          A what-if keeps today&apos;s population exactly as it is and only swaps the birth details. It does not
          simulate a different life, migration or history — just where those details would place you among everyone
          alive right now. Timing margin covers only the recording window of the birth time.
        </p>
      </div>
    </section>
  );
}
