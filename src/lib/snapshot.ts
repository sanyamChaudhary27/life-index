import "server-only";
import {
  MS_PER_YEAR,
  birthsOnDate,
  buildPyramid,
  buildTrajectory,
  cumulativeFlow,
  jan1Ms,
  liveStats,
  milestoneFacts,
  olderDeathsPerDay,
  populationAt,
  rankAt,
  sexShareOfBirths,
  timingUncertainty,
  type LocationModel,
  type MilestoneFacts,
  type Sex,
  type TrajectoryPoint,
  type WorldLive,
} from "./engine";
import {
  formatTimeInZone,
  getTimeZoneOffsetMs,
  getZonedParts,
  formatOffset,
  zonedTimeToUtcMs,
} from "./time";
import { getLocation, getModelIndex, getWorld, type LocationIndexEntry } from "./model";

export type RankVariantKey =
  | "world_total"
  | "world_male"
  | "world_female"
  | "country_total"
  | "country_male"
  | "country_female";

export interface BirthInput {
  birthDate: string; // YYYY-MM-DD (civil date at birthplace)
  birthTime: string | null; // HH:MM (24h) or null when unknown
  timeZone: string; // IANA zone
  countryId: number; // WPP location id
  sex: Sex;
}

export interface VariantSnapshot {
  older: number;
  younger: number;
  total: number;
  seniorityRank: number;
  youthRank: number;
  olderShare: number;
  youngerShare: number;
  /** Expected deaths per day among people older than the person. */
  olderDeathsPerDay: number;
  /** Net population change per day for this population. */
  netPerDay: number;
  /** 95% half-width from the birth-time recording window only. */
  uncertainty95: number;
}

export interface SinceBirth {
  populationAtBirth: number;
  populationNow: number;
  birthsSince: number;
  deathsSince: number;
  growthMultiple: number;
}

export interface PyramidPoint {
  label: string;
  ageStart: number;
  male: number;
  female: number;
  isUserCohort: boolean;
}

export interface SnapshotBirth {
  utcMs: number;
  date: string;
  time: string | null;
  timeZone: string;
  countryId: number;
  countryName: string;
  countryIso2: string;
  sex: Sex;
  precision: "minute" | "day";
  windowSeconds: number;
  ageUncertaintySeconds: number;
  localDateLabel: string;
  localTimeLabel: string | null;
  weekday: string;
  offsetLabel: string;
  ageYears: number;
}

export interface RankSnapshotData {
  now: number;
  meta: {
    modelVersion: string;
    builtAt: string;
    worldId: number;
    sourceLabel: string;
  };
  birth: SnapshotBirth;
  live: WorldLive;
  variants: Record<RankVariantKey, VariantSnapshot>;
  sinceBirth: SinceBirth | null;
  rankAtBirth: number | null;
  trajectory: { t: number; label: string; rank: number }[];
  pyramid: PyramidPoint[];
  cohort: {
    ageStart: number;
    label: string;
    birthsOnBirthDay: number;
    birthsInBirthYear: number;
  };
  facts: MilestoneFacts & { ageYears: number };
}

export class BirthInFutureError extends Error {
  constructor() {
    super("BIRTH_IN_FUTURE");
  }
}

export function resolveBirthInstant(input: Pick<BirthInput, "birthDate" | "birthTime" | "timeZone">): number {
  return zonedTimeToUtcMs(input.birthDate, input.birthTime ?? "00:00", input.timeZone);
}

function buildVariant(model: LocationModel, sex: Sex, birthUtc: number, now: number, windowSeconds: number): VariantSnapshot {
  const r = rankAt(model, sex, birthUtc, now);
  const birthYear = new Date(birthUtc).getUTCFullYear();
  const nowYear = new Date(now).getUTCFullYear();
  const unc = timingUncertainty(model, sex, birthYear, windowSeconds);
  const olderDeaths = olderDeathsPerDay(model, sex, birthUtc, now);
  const live = liveStats(model, now);
  const nowYi = Math.min(model.endYear - model.startYear, Math.max(0, nowYear - model.startYear));
  const share = sexShareOfBirths(model, sex, nowYi);
  const netPerDay =
    sex === "total" ? live.netPerDay : live.birthsPerDay * share - live.deathsPerDay * (1 - share);
  return {
    older: r.older,
    younger: r.younger,
    total: r.total,
    seniorityRank: r.seniorityRank,
    youthRank: r.youthRank,
    olderShare: r.olderShare,
    youngerShare: r.youngerShare,
    olderDeathsPerDay: olderDeaths,
    netPerDay,
    uncertainty95: unc,
  };
}

export function buildSnapshot(input: BirthInput, now: number = Date.now(), options: { includeTrajectory?: boolean } = {}): RankSnapshotData {
  const index = getModelIndex();
  const world = getWorld();
  const country = input.countryId === world.id ? world : getLocation(input.countryId);
  const countryEntry: LocationIndexEntry | undefined = index.locations.find((l) => l.id === country.id);

  const birthUtc = resolveBirthInstant(input);
  if (birthUtc > now + 60_000) throw new BirthInFutureError();

  const precision: "minute" | "day" = input.birthTime ? "minute" : "day";
  const windowSeconds = precision === "minute" ? 60 : 86_400;
  const parts = getZonedParts(birthUtc, input.timeZone);
  const localDateLabel = new Intl.DateTimeFormat("en-GB", {
    timeZone: input.timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(birthUtc));
  const localTimeLabel = input.birthTime ? formatTimeInZone(birthUtc, input.timeZone) : null;
  const offsetLabel = formatOffset(getTimeZoneOffsetMs(input.timeZone, birthUtc));

  const ageYears = (now - birthUtc) / MS_PER_YEAR;
  const cohortStart = ageYears >= 100 ? 100 : Math.max(0, Math.floor(ageYears / 5) * 5);
  const cohortLabel = cohortStart >= 100 ? "100+" : `${cohortStart}–${cohortStart + 4}`;

  const worldLive = liveStats(world, now);

  const variants: Record<RankVariantKey, VariantSnapshot> = {
    world_total: buildVariant(world, "total", birthUtc, now, windowSeconds),
    world_male: buildVariant(world, "male", birthUtc, now, windowSeconds),
    world_female: buildVariant(world, "female", birthUtc, now, windowSeconds),
    country_total: buildVariant(country, "total", birthUtc, now, windowSeconds),
    country_male: buildVariant(country, "male", birthUtc, now, windowSeconds),
    country_female: buildVariant(country, "female", birthUtc, now, windowSeconds),
  };

  const modelStart = jan1Ms(world.startYear);
  const hasHistory = birthUtc >= modelStart;
  const populationNow = worldLive.population;
  const sinceBirth: SinceBirth | null = hasHistory
    ? {
        populationAtBirth: populationAt(world, birthUtc),
        populationNow,
        birthsSince: cumulativeFlow(world.births, world.startYear, birthUtc, now),
        deathsSince: cumulativeFlow(world.deaths, world.startYear, birthUtc, now),
        growthMultiple: populationNow / populationAt(world, birthUtc),
      }
    : null;

  const trajectoryRaw: TrajectoryPoint[] =
    options.includeTrajectory === false ? [] : buildTrajectory(world, "total", birthUtc, now);
  const trajectory = trajectoryRaw.map((p) => ({ t: p.t, label: p.label, rank: p.rank }));

  const rawPyramid = buildPyramid(world, now, 5);
  const pyramid: PyramidPoint[] = rawPyramid.map((g) => ({
    label: g.label,
    ageStart: g.ageStart,
    male: g.male,
    female: g.female,
    isUserCohort: g.ageStart === cohortStart,
  }));

  const birthYear = new Date(birthUtc).getUTCFullYear();
  const yi = Math.min(world.endYear - world.startYear, Math.max(0, birthYear - world.startYear));
  const facts = { ...milestoneFacts(birthUtc, now), ageYears };

  return {
    now,
    meta: {
      modelVersion: index.version,
      builtAt: index.builtAt,
      worldId: world.id,
      sourceLabel: "UN World Population Prospects 2024",
    },
    birth: {
      utcMs: birthUtc,
      date: input.birthDate,
      time: input.birthTime,
      timeZone: input.timeZone,
      countryId: country.id,
      countryName: countryEntry?.name ?? country.name,
      countryIso2: country.iso2,
      sex: input.sex,
      precision,
      windowSeconds,
      ageUncertaintySeconds: windowSeconds / 2,
      localDateLabel,
      localTimeLabel,
      weekday: parts.weekday,
      offsetLabel,
      ageYears,
    },
    live: worldLive,
    variants,
    sinceBirth,
    rankAtBirth: hasHistory ? populationAt(world, birthUtc) : null,
    trajectory,
    pyramid,
    cohort: {
      ageStart: cohortStart,
      label: cohortLabel,
      birthsOnBirthDay: birthsOnDate(world, birthUtc),
      birthsInBirthYear: hasHistory ? world.births[yi] : 0,
    },
    facts,
  };
}
