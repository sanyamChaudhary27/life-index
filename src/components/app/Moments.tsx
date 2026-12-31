"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { RankSplitBar } from "../landing/QuickRankForm";
import {
  Alert,
  Bookmark,
  CalendarIcon,
  Check,
  ChevronDown,
  Clock,
  Close,
  CopyIcon,
  Globe,
  Info,
  Loader,
  Sparkle,
  Users,
} from "../Icons";
import { DiscoverySpotlight } from "./Discoveries";
import LifeInNumbers from "./LifeInNumbers";
import PopulationPyramid from "./PopulationPyramid";
import RankJourneyChart from "./RankJourneyChart";
import Segmented from "./Segmented";
import type { Discovery } from "@/lib/discovery-types";
import type { Sex } from "@/lib/engine";
import { formatCompact, formatFixed, formatInt, formatShare } from "@/lib/format";
import type { MomentVariantStats, PublicMoment, PublicProfile } from "@/lib/profile";
import type { RankSnapshotData, RankVariantKey } from "@/lib/snapshot";
import { dayKeyInZone, zoneCity } from "@/lib/time";

interface Props {
  initialMoments: PublicMoment[];
  profile: PublicProfile;
  /** Earliest date the population model can honestly describe (birth date or model start). */
  minMomentDate: string;
}

function sortMoments(list: PublicMoment[]): PublicMoment[] {
  return [...list].sort((a, b) =>
    a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date),
  );
}

function parseCalendarDate(date: string): Date {
  return new Date(`${date}T12:00:00Z`);
}

function prettyDate(date: string): string {
  return parseCalendarDate(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function shortDate(date: string): string {
  return parseCalendarDate(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function utcLabel(ms: number): string {
  return new Date(ms).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  });
}

/**
 * The complete frozen dossier for a saved moment: every statistic the live
 * dashboard shows, rebuilt as of that exact instant — interactive six-way
 * rank explorer, world flows, since-birth totals, climb chart, age pyramid,
 * life in numbers and that moment's own discoveries.
 */
function MomentDossier({
  moment,
  detail,
  discoveries,
}: {
  moment: PublicMoment;
  detail: RankSnapshotData;
  discoveries: Discovery[];
}) {
  const [scope, setScope] = useState<"world" | "country">("world");
  const [compare, setCompare] = useState<Sex>(moment.sex);

  const variantKey = `${scope}_${compare}` as RankVariantKey;
  const variant = detail.variants[variantKey];
  const place = moment.countryName;
  const sexNoun = compare === "female" ? "women" : "men";
  const group =
    compare === "total"
      ? `people${scope === "country" ? ` in ${place}` : ""}`
      : `${sexNoun}${scope === "country" ? ` in ${place}` : " worldwide"}`;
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
  const momentum = variant.olderDeathsPerDay;
  const live = detail.live;
  const since = detail.sinceBirth;
  const momentYear = new Date(detail.now).getUTCFullYear();
  const weekday = new Date(detail.now).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

  return (
    <div id={`moment-dossier-${moment.identifier}`} className="mt-5 space-y-4 border-t border-white/[0.07] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">Full snapshot · as of that moment</p>
        <div className="flex flex-wrap gap-2">
          <span className="chip">Frozen at {utcLabel(detail.now)} UTC</span>
          <span className="chip">
            <CalendarIcon size={12} className="text-gold-soft/80" /> Age then{" "}
            <span className="num font-semibold text-cream">{moment.ageYears.toFixed(2)}</span>
          </span>
        </div>
      </div>

      {/* Interactive six-way rank */}
      <section className="card relative overflow-hidden p-5 sm:p-7" aria-label="Seniority rank on that day">
        <div className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.15),transparent_65%)]" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="eyebrow">
              Seniority rank on that day · {scope === "world" ? "World" : place} ·{" "}
              {compare === "total" ? "everyone" : compare === "female" ? "women" : "men"}
            </p>
            <p className="num mt-3 text-[2rem] font-semibold leading-[0.95] tracking-[-0.035em] text-cream sm:text-[2.8rem]">
              <span className="text-gradient-gold">#</span>
              {formatInt(variant.seniorityRank)}
            </p>
          </div>
          <div className="flex flex-col gap-2 lg:items-end">
            <Segmented<"world" | "country">
              ariaLabel="Choose population scope for this moment"
              value={scope}
              onChange={setScope}
              options={[
                { value: "world", label: "World" },
                { value: "country", label: place },
              ]}
            />
            <Segmented<Sex>
              ariaLabel="Compare everyone, women or men for this moment"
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

        <p className="relative mt-4 max-w-2xl text-[0.94rem] leading-relaxed text-cream/90">
          About <strong className="font-bold text-gold-soft">{formatInt(variant.older)}</strong> {group} alive that day were
          older than you. You were older than <strong className="font-bold text-mint">{formatShare(youngerShare)}</strong>{" "}
          of {peerNoun}.
        </p>

        <div className="relative mt-5">
          <div className="relative flex h-3 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full bg-gradient-to-r from-[#7c511c] via-gold to-gold-soft"
              style={{ width: `${Math.max(0.4, olderPct)}%` }}
              title={`Older than you: ${formatInt(variant.older)}`}
            />
            <div className="relative z-10 h-full w-[3px] shrink-0 bg-cream" />
            <div
              className="h-full bg-gradient-to-r from-mint via-[#4fc7ad] to-[#2f8f86]"
              style={{ width: `${Math.max(0.4, youngerPct)}%` }}
              title={`Younger than you: ${formatInt(variant.younger)}`}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[0.76rem] text-fog">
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

        <div className="relative mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
            <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Older than you</p>
            <p className="num mt-1.5 text-[1.2rem] font-semibold text-cream">{formatInt(variant.older)}</p>
            <p className="mt-0.5 text-[0.72rem] text-fog-dim">born before you, alive that day</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
            <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Younger than you</p>
            <p className="num mt-1.5 text-[1.2rem] font-semibold text-cream">{formatInt(variant.younger)}</p>
            <p className="mt-0.5 text-[0.72rem] text-fog-dim">born after you, alive that day</p>
          </div>
          <div className="rounded-2xl border border-gold/20 bg-gold/[0.05] p-4">
            <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-gold-soft/80">Daily climb then</p>
            <p className="num mt-1.5 text-[1.2rem] font-semibold text-gold-soft">
              {momentum >= 10 ? `+${formatInt(momentum)}` : `+${formatFixed(momentum, 1)}`}
            </p>
            <p className="mt-0.5 text-[0.72rem] text-fog">
              older people expected to pass each day — your rank climbed by about that much
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex flex-wrap items-center gap-2">
          <span
            className="chip"
            title="95% interval from not knowing where inside your recorded time window you were born. UN model error is additional."
          >
            <Clock size={12} className="text-gold" /> Timing margin ±{formatInt(variant.uncertainty95)} places (95%)
          </span>
          <span className="chip" title="If #1 were the youngest living person instead">
            <Users size={12} className="text-mint" /> Youth rank #{formatInt(Math.round(variant.youthRank))}
          </span>
          <span className="chip">
            <Globe size={12} className="text-sky" /> Total that day{" "}
            <span className="num font-semibold text-cream">{formatCompact(variant.total, 2)}</span>
          </span>
        </div>
      </section>

      {/* World on that day + since you arrived */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card relative overflow-hidden p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(99,230,195,0.13),transparent_65%)]" />
          <div className="relative flex items-center justify-between gap-3">
            <p className="eyebrow">The world on that day</p>
            <Globe size={16} className="text-mint" />
          </div>
          <p className="num relative mt-3 text-[1.9rem] font-semibold leading-none tracking-[-0.03em] text-cream">
            {formatInt(live.population)}
          </p>
          <p className="relative mt-2 text-[0.8rem] text-fog">
            people alive · <span className="text-cream/90">{momentYear}</span> UN estimate
          </p>
          <div className="relative mt-5 space-y-2.5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[0.8rem] text-fog">
                <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Babies born that day
              </span>
              <span className="num text-[0.92rem] font-semibold text-cream">{formatInt(live.birthsPerDay)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[0.8rem] text-fog">
                <span className="h-1.5 w-1.5 rounded-full bg-rose" /> People who died that day
              </span>
              <span className="num text-[0.92rem] font-semibold text-cream">{formatInt(live.deathsPerDay)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-gold/20 bg-gold/[0.05] px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[0.8rem] text-fog">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Net growth that day
              </span>
              <span className="num text-[0.92rem] font-semibold text-gold-soft">
                {live.netPerDay >= 0 ? "+" : "−"}
                {formatInt(Math.abs(live.netPerDay))}
              </span>
            </div>
          </div>
          <p className="relative mt-4 text-[0.72rem] leading-relaxed text-fog-dim">
            Flows ticked at {live.birthsPerSecond.toFixed(2)} births and {live.deathsPerSecond.toFixed(2)} deaths per
            second across that {weekday} in the UN&apos;s {momentYear} model. Daily figures are the year&apos;s totals
            spread evenly across its days.
          </p>
        </section>

        <section className="card relative overflow-hidden p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Since you arrived · up to that day</p>
            <span className="chip">{new Date(detail.birth.utcMs).getUTCFullYear()}</span>
          </div>
          {since ? (
            <>
              <p className="num mt-3 text-[1.9rem] font-semibold leading-none text-cream">
                {formatInt(since.birthsSince)}
              </p>
              <p className="mt-2 max-w-md text-[0.86rem] leading-relaxed text-fog">
                babies had been born around the world between your first breath and that moment — and{" "}
                <span className="num text-cream/90">{formatInt(since.deathsSince)}</span> people had died.
              </p>

              <div className="mt-5 space-y-3.5">
                <div>
                  <div className="flex items-baseline justify-between gap-3 text-[0.78rem] text-fog">
                    <span>World the day you arrived</span>
                    <span className="num text-cream">{formatInt(since.populationAtBirth)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-mint to-[#3bb5a0]"
                      style={{ width: `${Math.min(100, (since.populationAtBirth / since.populationNow) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-baseline justify-between gap-3 text-[0.78rem] text-fog">
                    <span>World on that day</span>
                    <span className="num text-cream">{formatInt(since.populationNow)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.05]">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-gold to-gold-soft" />
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
                  <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-fog-dim">World had grown</p>
                  <p className="num mt-1.5 text-[1.15rem] font-semibold text-gold-soft">
                    ×{since.growthMultiple.toFixed(2)}
                  </p>
                  <p className="mt-0.5 text-[0.72rem] text-fog-dim">
                    +{formatCompact(since.populationNow - since.populationAtBirth)} more people
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
                  <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Net change by then</p>
                  <p className="num mt-1.5 text-[1.15rem] font-semibold text-mint">
                    {since.birthsSince - since.deathsSince >= 0 ? "+" : "−"}
                    {formatCompact(Math.abs(since.birthsSince - since.deathsSince))}
                  </p>
                  <p className="mt-0.5 text-[0.72rem] text-fog-dim">births minus deaths worldwide</p>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-3">
              <p className="font-display text-[1.8rem] leading-tight text-cream">
                You arrived before <em className="italic text-gradient-gold">1950.</em>
              </p>
              <p className="mt-3 text-[0.86rem] leading-relaxed text-fog">
                The UN&apos;s single-age series begins in 1950, so the world on your birth day isn&apos;t in this model.
                Everything on this dossier — your rank, age, the world on that day, the climb and the pyramids — is
                computed in full for the date you chose.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Charts */}
      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <RankJourneyChart
            points={detail.trajectory}
            rankAtBirth={detail.rankAtBirth}
            endLabel="That day"
            eyebrow="Your rank through life · up to that day"
            title="The climb up to that moment"
          />
        </div>
        <div className="xl:col-span-5">
          <PopulationPyramid
            pyramid={detail.pyramid}
            year={momentYear}
            cohortLabel={detail.cohort.label}
            aliveWord="then"
          />
        </div>
      </div>

      {/* Life in numbers */}
      <LifeInNumbers facts={detail.facts} birth={detail.birth} />

      {/* Discoveries for that moment */}
      {discoveries.length > 0 && (
        <section className="card relative overflow-hidden p-5 sm:p-7">
          <DiscoverySpotlight
            discoveries={discoveries}
            limit={6}
            id={`moment-discoveries-${moment.identifier}`}
            eyebrow="Discoveries, frozen in time"
            title="What was true on that day"
            intro="Dynamic findings computed for this exact moment — they describe the world as it stood then, not today."
            columnsClass="sm:grid-cols-2 xl:grid-cols-3"
          />
        </section>
      )}

      {/* Provenance */}
      <div className="grid gap-2.5 rounded-2xl border border-white/[0.07] bg-black/20 p-4 text-[0.76rem] sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Moment, local time</p>
          <p className="mt-1 text-cream/90">
            {moment.date} · <span className="num">{moment.time}</span> ({moment.timeZone})
          </p>
        </div>
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Moment in UTC</p>
          <p className="num mt-1 text-cream/90">{utcLabel(detail.now)}</p>
        </div>
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Your birth instant</p>
          <p className="num mt-1 text-cream/90">
            {utcLabel(detail.birth.utcMs)} · {detail.birth.offsetLabel}
          </p>
        </div>
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-fog-dim">Model</p>
          <p className="mt-1 text-cream/90">{detail.meta.sourceLabel} · medium variant</p>
        </div>
      </div>
    </div>
  );
}

function MomentCard({
  moment,
  copiedId,
  onCopy,
  confirmDelete,
  deleting,
  onAskRemove,
  onCancelRemove,
  onConfirmRemove,
}: {
  moment: PublicMoment;
  copiedId: string | null;
  onCopy: (id: string) => void;
  confirmDelete: boolean;
  deleting: boolean;
  onAskRemove: () => void;
  onCancelRemove: () => void;
  onConfirmRemove: () => void;
}) {
  const d = parseCalendarDate(moment.date);
  const weekday = d.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
  const dayNum = d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "UTC" });
  const monthShort = d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });

  const world = moment.variants.world_total;
  const country = moment.variants.country_total;
  const worldBySex: MomentVariantStats | null =
    moment.sex === "total" ? null : moment.variants[moment.sex === "female" ? "world_female" : "world_male"];
  const sexNoun = moment.sex === "female" ? "women" : "men";
  const copied = copiedId === moment.identifier;
  const [expanded, setExpanded] = useState(false);
  const hasDetail = moment.detail !== null;

  return (
    <article
      id={`moment-${moment.identifier}`}
      className="relative rounded-2xl border border-white/[0.08] bg-black/25 p-5 transition-colors hover:border-white/[0.14] sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: occasion, date, identity */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-gold/25 bg-gold/[0.07] leading-none">
              <span className="num text-[1.05rem] font-extrabold text-gold-soft">{dayNum}</span>
              <span className="mt-0.5 text-[0.56rem] font-bold uppercase tracking-[0.14em] text-fog">
                {monthShort}
              </span>
            </span>
            <div className="min-w-0">
              <h3 className="break-words text-[1.08rem] font-bold leading-snug text-cream">{moment.occasion}</h3>
              <p className="mt-1 text-[0.78rem] leading-relaxed text-fog">
                {weekday}, {prettyDate(moment.date)} · <span className="num">{moment.time}</span> local ·{" "}
                {moment.countryName}
              </p>
            </div>
          </div>

          {moment.note && (
            <p className="mt-3.5 border-l-2 border-gold/25 pl-3 text-[0.86rem] italic leading-relaxed text-fog">
              {moment.note}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.045] py-1 pl-3 pr-1 text-[0.72rem] text-fog">
              <span className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-fog-dim">ID</span>
              <span className="num font-semibold tracking-wide text-cream">{moment.identifier}</span>
              <button
                type="button"
                id={`moment-copy-${moment.identifier}`}
                onClick={() => onCopy(moment.identifier)}
                className="ml-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-fog transition-colors hover:bg-white/10 hover:text-cream"
                aria-label={copied ? `Copied identifier ${moment.identifier}` : `Copy identifier ${moment.identifier}`}
                title={copied ? "Copied" : "Copy ID"}
              >
                {copied ? <Check size={13} className="text-mint" /> : <CopyIcon size={13} />}
              </button>
            </span>
            <span className="chip">
              <CalendarIcon size={12} className="text-gold-soft/80" /> Age then{" "}
              <span className="num font-semibold text-cream">{moment.ageYears.toFixed(1)}</span>
            </span>
            <span className="chip" title="95% margin from the birth-time recording window at that moment">
              <Clock size={12} className="text-gold-soft/80" /> Timing margin{" "}
              <span className="num font-semibold text-cream">±{formatInt(world.uncertainty95)}</span>
            </span>
          </div>
        </div>

        {/* Right: the stats on that day */}
        <div className="w-full shrink-0 lg:w-[350px] xl:w-[400px]">
          <div className="rounded-2xl border border-gold/20 bg-gold/[0.045] p-4 sm:p-5">
            <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-gold-soft/85">
              Seniority rank on that day
            </p>
            <p className="num mt-2 text-[1.7rem] font-extrabold leading-none text-gradient-gold">
              #{formatInt(world.seniorityRank)}
            </p>
            <p className="mt-2.5 text-[0.8rem] leading-relaxed text-fog">
              About <span className="num font-semibold text-cream">{formatInt(world.older)}</span> people alive that day
              were older than you — out of <span className="num font-semibold text-cream">{formatCompact(world.total, 2)}</span>{" "}
              people on Earth.
            </p>
            <div className="mt-3.5">
              <RankSplitBar olderShare={world.olderShare} youngerShare={world.youngerShare} height="h-2" />
            </div>
            <div className="mt-2 flex items-center justify-between text-[0.7rem]">
              <span className="font-semibold text-gold-soft">{formatShare(world.olderShare)} older</span>
              <span className="font-semibold text-mint">{formatShare(world.youngerShare)} younger</span>
            </div>

            <div className="mt-3.5 space-y-2 border-t border-white/[0.07] pt-3.5 text-[0.78rem] leading-relaxed">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="whitespace-nowrap text-fog">
                  In <span className="font-semibold text-cream">{moment.countryName}</span>
                </span>
                <span className="ml-auto whitespace-nowrap text-right text-fog">
                  <span className="num font-semibold text-cream">#{formatInt(country.seniorityRank)}</span>
                  <span className="ml-2 text-[0.72rem] text-fog-dim">{formatShare(country.olderShare)} older</span>
                </span>
              </div>
              {worldBySex && (
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="whitespace-nowrap text-fog">
                    Among <span className="font-semibold text-cream">{sexNoun} worldwide</span>
                  </span>
                  <span className="ml-auto whitespace-nowrap text-right text-fog">
                    <span className="num font-semibold text-cream">#{formatInt(worldBySex.seniorityRank)}</span>
                    <span className="ml-2 text-[0.72rem] text-fog-dim">{formatShare(worldBySex.olderShare)} older</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full dossier toggle */}
      {hasDetail && (
        <>
          <button
            type="button"
            id={`moment-toggle-${moment.identifier}`}
            aria-expanded={expanded}
            aria-controls={`moment-dossier-${moment.identifier}`}
            onClick={() => setExpanded((v) => !v)}
            className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-left transition-colors hover:border-gold/30 hover:bg-gold/[0.04]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/[0.08] text-gold-soft">
                <Sparkle size={14} />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.82rem] font-bold text-cream">
                  {expanded ? "Hide the full snapshot" : "Open the full snapshot"}
                </span>
                <span className="mt-0.5 block text-[0.72rem] leading-snug text-fog-dim">
                  Every dashboard stat frozen on this day — all six ranks, world flows, climb chart, age pyramid,
                  life in numbers and its own discoveries
                </span>
              </span>
            </span>
            <ChevronDown
              size={17}
              className={`shrink-0 text-fog transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
            />
          </button>
          {expanded && (
            <div className="animate-fade-up">
              {moment.detail ? (
                <MomentDossier moment={moment} detail={moment.detail} discoveries={moment.discoveries} />
              ) : (
                <p className="mt-4 flex items-start gap-2 rounded-2xl border border-white/[0.08] bg-black/20 px-4 py-3 text-[0.8rem] text-fog">
                  <Info size={14} className="mt-0.5 shrink-0 text-fog" />
                  The full dossier for this snapshot couldn&apos;t be loaded. Remove and re-save this moment to rebuild
                  it.
                </p>
              )}
            </div>
          )}
        </>
      )}

      {/* Footer: provenance + remove */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
        <p className="text-[0.72rem] text-fog-dim">
          Bookmarked {shortDate(moment.createdAt.slice(0, 10))} · full snapshot as of that moment, not today
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            id={`moment-remove-${moment.identifier}`}
            onClick={onAskRemove}
            disabled={deleting}
            className="text-[0.74rem] font-semibold text-fog-dim transition-colors hover:text-rose disabled:opacity-50"
          >
            Remove
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-[0.74rem]">
            <span className="text-fog">Remove this moment?</span>
            <button
              type="button"
              id={`moment-confirm-${moment.identifier}`}
              onClick={onConfirmRemove}
              disabled={deleting}
              className="rounded-full border border-rose/40 bg-rose/[0.12] px-3 py-1 font-bold text-[#ffd3d9] transition-colors hover:bg-rose/20 disabled:opacity-50"
            >
              {deleting ? "Removing…" : "Yes, remove"}
            </button>
            <button
              type="button"
              id={`moment-cancel-remove-${moment.identifier}`}
              onClick={onCancelRemove}
              disabled={deleting}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-semibold text-fog transition-colors hover:bg-white/10 hover:text-cream disabled:opacity-50"
            >
              Keep it
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default function Moments({ initialMoments, profile, minMomentDate }: Props) {
  const router = useRouter();
  const [moments, setMoments] = useState<PublicMoment[]>(() => sortMoments(initialMoments));
  const [composerOpen, setComposerOpen] = useState(initialMoments.length === 0);
  const [occasion, setOccasion] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<PublicMoment | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [todayDate, setTodayDate] = useState("");
  const copiedTimer = useRef<number | null>(null);

  // Keep local list in sync when the server refreshes the page.
  useEffect(() => {
    setMoments(sortMoments(initialMoments));
  }, [initialMoments]);

  // Today's date in the birthplace time zone, computed on the client to avoid SSR drift.
  useEffect(() => {
    const update = () => setTodayDate(dayKeyInZone(Date.now(), profile.timeZone));
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, [profile.timeZone]);

  useEffect(() => {
    return () => {
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    };
  }, []);

  const minPretty = useMemo(() => prettyDate(minMomentDate), [minMomentDate]);

  async function copyId(id: string) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(id);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = id;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (!ok) return;
    setCopiedId(id);
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopiedId(null), 1800);
  }

  function openComposer() {
    setComposerOpen(true);
    setSavedNotice(null);
    setFormError(null);
  }

  function closeComposer() {
    if (submitting) return;
    setComposerOpen(false);
    setFormError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSavedNotice(null);

    const trimmedOccasion = occasion.trim();
    if (!trimmedOccasion) {
      setFormError("Give this moment a name — like “Graduation day” or “First day at work”.");
      return;
    }
    if (!date) {
      setFormError("Choose a date for this moment.");
      return;
    }
    if (date < minMomentDate) {
      setFormError(`Pick a date from ${minPretty} onward — earlier days are before you were born or before our records begin.`);
      return;
    }
    if (todayDate && date > todayDate) {
      setFormError("That moment is still in the future. Pick today or a day that has already happened.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/moments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          occasion: trimmedOccasion,
          date,
          time: time || null,
          note: note.trim() || null,
        }),
      });
      const data = (await res.json()) as { moment?: PublicMoment; error?: string };
      if (!res.ok || !data.moment) {
        setFormError(data.error ?? "We couldn't save that moment. Please try again.");
        return;
      }
      const created = data.moment;
      setMoments((prev) => sortMoments([created, ...prev.filter((m) => m.identifier !== created.identifier)]));
      setSavedNotice(created);
      setComposerOpen(false);
      setOccasion("");
      setDate("");
      setTime("");
      setNote("");
      setListError(null);
      router.refresh();
    } catch {
      setFormError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    setListError(null);
    try {
      const res = await fetch("/api/moments/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: id }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setListError(data.error ?? "We couldn't remove that moment. Please try again.");
        if (res.status === 404) {
          setMoments((prev) => prev.filter((m) => m.identifier !== id));
          if (savedNotice?.identifier === id) setSavedNotice(null);
        }
        setConfirmDeleteId(null);
        router.refresh();
        return;
      }
      setMoments((prev) => prev.filter((m) => m.identifier !== id));
      if (savedNotice?.identifier === id) setSavedNotice(null);
      setConfirmDeleteId(null);
      router.refresh();
    } catch {
      setListError("We couldn't reach the server. Try again.");
    } finally {
      setDeletingId(null);
    }
  }

  const zoneHint = `${zoneCity(profile.timeZone)} · ${profile.timeZone}`;

  return (
    <section id="moments" className="card relative overflow-hidden p-6 sm:p-8 xl:col-span-12">
      <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.11),transparent_65%)]" />

      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow">Saved moments</p>
          <h2 className="mt-2 text-[1.25rem] font-bold tracking-tight text-cream">
            Some days deserve a bookmark
          </h2>
          <p className="mt-2 text-[0.86rem] leading-relaxed text-fog">
            A graduation, a wedding, a first day in a new country — pick a day that mattered and we&apos;ll keep exactly
            where you stood among everyone alive on that day. Each snapshot gets its own reference ID and opens into a
            full dossier: every dashboard stat, chart and discovery, frozen as of that moment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {moments.length > 0 && (
            <span className="chip">
              <Bookmark size={12} className="text-gold" /> {moments.length} saved{" "}
              {moments.length === 1 ? "moment" : "moments"}
            </span>
          )}
          {!composerOpen && (
            <button
              type="button"
              id="moment-add"
              onClick={openComposer}
              className="btn btn-primary !px-5 !py-2.5 text-[0.86rem]"
            >
              <Sparkle size={15} /> Save a moment
            </button>
          )}
        </div>
      </div>

      {/* Confirmation after saving */}
      {savedNotice && (
        <div
          role="status"
          id="moment-saved"
          className="animate-fade-up relative mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mint/30 bg-mint/[0.06] px-4 py-3.5"
        >
          <div className="flex items-start gap-2.5">
            <Check size={17} className="mt-0.5 shrink-0 text-mint" />
            <div>
              <p className="text-[0.88rem] font-semibold text-[#c9f7eb]">
                Saved “{savedNotice.occasion}” — {prettyDate(savedNotice.date)}
              </p>
              <p className="mt-0.5 text-[0.78rem] leading-relaxed text-fog">
                Reference ID{" "}
                <span className="num font-semibold tracking-wide text-cream">{savedNotice.identifier}</span> · it
                identifies this snapshot in your list and in your data export.
              </p>
            </div>
          </div>
          <button
            type="button"
            id="moment-copy-saved"
            onClick={() => copyId(savedNotice.identifier)}
            className="inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint/[0.08] px-3.5 py-1.5 text-[0.76rem] font-bold text-[#c9f7eb] transition-colors hover:bg-mint/[0.16]"
          >
            {copiedId === savedNotice.identifier ? (
              <>
                <Check size={13} /> Copied
              </>
            ) : (
              <>
                <CopyIcon size={13} /> Copy ID
              </>
            )}
          </button>
        </div>
      )}

      {/* Composer */}
      {composerOpen && (
        <form
          onSubmit={submit}
          noValidate
          id="moment-form"
          className="animate-fade-up relative mt-6 rounded-2xl border border-gold/20 bg-gold/[0.035] p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.88rem] font-bold text-gold-soft">Bookmark a day that mattered</p>
              <p className="mt-1 text-[0.78rem] leading-relaxed text-fog">
                You&apos;ll get the full picture at that exact moment — every dashboard stat, chart and discovery, not
                today&apos;s numbers.
              </p>
            </div>
            <button
              type="button"
              onClick={closeComposer}
              disabled={submitting}
              aria-label="Close the moment form"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-fog transition-colors hover:bg-white/10 hover:text-cream disabled:opacity-50"
            >
              <Close size={16} />
            </button>
          </div>

          <div className="mt-5 grid gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-12">
            <div className="sm:col-span-2 lg:col-span-5">
              <label className="field-label" htmlFor="moment-occasion">
                Occasion
              </label>
              <input
                id="moment-occasion"
                type="text"
                className="field"
                placeholder="e.g. Graduation day"
                value={occasion}
                onChange={(e) => {
                  setOccasion(e.target.value);
                  if (formError) setFormError(null);
                }}
                maxLength={60}
                autoComplete="off"
                disabled={submitting}
              />
            </div>
            <div className="lg:col-span-4">
              <label className="field-label" htmlFor="moment-date">
                Date
              </label>
              <input
                id="moment-date"
                type="date"
                className="field num"
                min={minMomentDate}
                max={todayDate || undefined}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (formError) setFormError(null);
                }}
                disabled={submitting}
              />
            </div>
            <div className="lg:col-span-3">
              <label className="field-label" htmlFor="moment-time">
                Time <span className="font-medium normal-case tracking-normal text-fog-dim">(optional)</span>
              </label>
              <input
                id="moment-time"
                type="time"
                className="field num"
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  if (formError) setFormError(null);
                }}
                disabled={submitting}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-12">
              <label className="field-label" htmlFor="moment-note">
                Note <span className="font-medium normal-case tracking-normal text-fog-dim">(optional)</span>
              </label>
              <input
                id="moment-note"
                type="text"
                className="field"
                placeholder="A detail you want to remember — where you were, who was there…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={160}
                autoComplete="off"
                disabled={submitting}
              />
            </div>
          </div>

          <p className="mt-4 text-[0.76rem] leading-relaxed text-fog-dim">
            The date and time are local to your birthplace ({zoneHint}). Leave the time blank and we&apos;ll use midday
            (12:00). Choose any day from {minPretty} up to today.
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-3 text-[0.82rem] text-[#ffd3d9]"
            >
              <Alert size={16} className="mt-0.5 shrink-0 text-rose" />
              <span>{formError}</span>
            </div>
          )}

          <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={closeComposer}
              disabled={submitting}
              className="btn btn-ghost !px-5 !py-2.5 text-[0.86rem]"
            >
              Cancel
            </button>
            <button type="submit" id="moment-submit" className="btn btn-primary !px-6 !py-2.5 text-[0.86rem]" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader size={15} /> Saving the moment…
                </>
              ) : (
                <>
                  <Bookmark size={15} /> Save this moment
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {listError && (
        <div
          role="alert"
          className="relative mt-5 flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-3 text-[0.82rem] text-[#ffd3d9]"
        >
          <Alert size={16} className="mt-0.5 shrink-0 text-rose" />
          <span>{listError}</span>
        </div>
      )}

      {moments.length > 0 ? (
        <div className="relative mt-6 space-y-3">
          {moments.map((m) => (
            <MomentCard
              key={m.identifier}
              moment={m}
              copiedId={copiedId}
              onCopy={copyId}
              confirmDelete={confirmDeleteId === m.identifier}
              deleting={deletingId === m.identifier}
              onAskRemove={() => {
                setConfirmDeleteId(m.identifier);
                setListError(null);
              }}
              onCancelRemove={() => setConfirmDeleteId(null)}
              onConfirmRemove={() => remove(m.identifier)}
            />
          ))}
        </div>
      ) : (
        !composerOpen && (
          <div className="relative mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.12] bg-black/20 px-5 py-9 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-gold-soft">
              <Bookmark size={18} />
            </span>
            <p className="mt-3 text-[0.9rem] font-semibold text-cream">No bookmarked days yet</p>
            <p className="mt-1 max-w-md text-[0.8rem] leading-relaxed text-fog">
              Pick a day that mattered — we&apos;ll keep where you stood among everyone alive on that day, with a
              reference ID you can note down.
            </p>
          </div>
        )
      )}

      <p className="relative mt-4 text-[0.76rem] leading-relaxed text-fog-dim">
        {moments.length === 0
          ? "Saved moments live with your account, appear in your JSON export, and are cleared if you change your birth details."
          : "Each moment opens into a full frozen dossier — all six ranks, world flows, climb chart, age pyramid, life in numbers and discoveries as of that day. Ranks are estimates from UN population data; changing your birth details in Account clears saved moments."}
      </p>
    </section>
  );
}
