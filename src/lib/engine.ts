/**
 * Life Index demographic engine (pure TypeScript, no I/O).
 *
 * Model
 * -----
 * The UN World Population Prospects 2024 (medium variant) publishes, for each
 * location and year:
 *   - population on 1 January and 1 July, births and deaths for the calendar year
 *   - population by single year of age (0..99, 100+) on 1 July
 *
 * A person's "seniority rank" among a living population is
 *
 *     rank(t) = 1 + (# people alive at t who were born strictly before b)
 *
 * where b is the person's birth instant (UTC) and t >= b. Rank #1 is the
 * oldest living person. The "youth rank" is the mirror image (#1 = youngest).
 *
 * To count people born before b we place b on the model's 1 July age grid:
 * at anchor R_y = 1 July of year y the person's exact age is a = (R_y - b)/Y.
 * Every living person in an older single-year age bucket is older than b; the
 * people in the bucket that contains the person are split uniformly, because
 * WPP does not tell us where inside a year of age a person sits. Values for
 * arbitrary t are then interpolated linearly between the two surrounding
 * 1 July anchors. When the birth instant falls inside the current anchor
 * interval we add an exact knot at t = b, where every other living person is
 * older (older(b) = population(b) - 1).
 */

export type Sex = "total" | "male" | "female";

export interface LocationModel {
  id: number;
  name: string;
  iso2: string;
  iso3: string;
  startYear: number;
  endYear: number;
  /** Births in the calendar year, whole persons. */
  births: number[];
  /** Deaths in the calendar year, whole persons. */
  deaths: number[];
  /** Total population on 1 January, whole persons. */
  popJan1: number[];
  /** Total population on 1 July, whole persons. */
  popJul1: number[];
  /** male[yearIndex][ageIndex 0..100] on 1 July, whole persons. */
  male: number[][];
  /** female[yearIndex][ageIndex 0..100] on 1 July, whole persons. */
  female: number[][];
}

export const AGE_BUCKETS = 101;
/** Ages 100+ are spread uniformly over [100, 100 + TAIL) for ranking. */
export const CENTENARIAN_TAIL_YEARS = 10;
export const MS_PER_SECOND = 1000;
export const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 3_600_000;
export const MS_PER_DAY = 86_400_000;
/** Mean Gregorian year length: 365.2425 days. */
export const MS_PER_YEAR = 365.2425 * MS_PER_DAY;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function jan1Ms(year: number): number {
  return Date.UTC(year, 0, 1);
}

export function jul1Ms(year: number): number {
  return Date.UTC(year, 6, 1);
}

function yearIndexOf(model: LocationModel, year: number): number {
  return clamp(year - model.startYear, 0, model.endYear - model.startYear);
}

function populationAtAnchor(model: LocationModel, yi: number): number {
  return model.popJul1[yi];
}

function popAtAge(model: LocationModel, sex: Sex, yi: number, age: number): number {
  if (age < 0 || age >= AGE_BUCKETS) return 0;
  if (sex === "male") return model.male[yi][age];
  if (sex === "female") return model.female[yi][age];
  return model.male[yi][age] + model.female[yi][age];
}

/**
 * Total living population in `model` at instant t (ms since Unix epoch).
 * Interpolates the 1 January stock with the year's births minus deaths, which
 * reproduces WPP's 1 July totals to within rounding.
 */
export function populationAt(model: LocationModel, t: number): number {
  const startMs = jan1Ms(model.startYear);
  if (t <= startMs) return model.popJan1[0];
  const year = new Date(t).getUTCFullYear();
  if (year > model.endYear) {
    const ly = model.endYear - model.startYear;
    return model.popJan1[ly] + (model.births[ly] - model.deaths[ly]);
  }
  const yi = yearIndexOf(model, year);
  const a = jan1Ms(year);
  const b = jan1Ms(year + 1);
  const frac = (t - a) / (b - a);
  return model.popJan1[yi] + (model.births[yi] - model.deaths[yi]) * frac;
}

/**
 * Number of people alive at the 1 July anchor of year index `yi` who were born
 * strictly before instant `birthMs`. For anchors before the birth instant every
 * living person is older (all of them were born before `birthMs`).
 */
function olderAtAnchor(model: LocationModel, sex: Sex, yi: number, birthMs: number): number {
  const anchor = jul1Ms(model.startYear + yi);
  const ageYears = (anchor - birthMs) / MS_PER_YEAR;
  const aliveAtAnchor = populationAtAnchor(model, yi);

  if (ageYears <= 0) return aliveAtAnchor;

  if (ageYears >= 100 + CENTENARIAN_TAIL_YEARS) return 0;

  if (ageYears >= 100) {
    // The open-ended 100+ bucket is treated as uniform on [100, 110).
    const f = (ageYears - 100) / CENTENARIAN_TAIL_YEARS;
    return popAtAge(model, sex, yi, 100) * (1 - f);
  }

  const k = Math.floor(ageYears);
  const f = ageYears - k;
  let older = 0;
  for (let age = k + 1; age < AGE_BUCKETS; age++) {
    older += popAtAge(model, sex, yi, age);
  }
  // People in the same single-year bucket whose age is above the person's age.
  older += (1 - f) * popAtAge(model, sex, yi, k);
  return older;
}

/**
 * Estimated number of people alive at instant t who were born strictly before
 * the birth instant b. Defined for t >= b. Non-increasing in t (people born
 * before b can only leave the population).
 */
export function olderThanAt(model: LocationModel, sex: Sex, birthMs: number, t: number): number {
  if (t <= birthMs) {
    // At the moment of birth, every other living person is older.
    return Math.max(0, populationAt(model, birthMs) - 1);
  }

  const year = new Date(t).getUTCFullYear();
  const y = clamp(year >= model.startYear ? (t >= jul1Ms(year) ? year : year - 1) : model.startYear, model.startYear, model.endYear - 1);
  const left = jul1Ms(y);
  const right = jul1Ms(y + 1);

  const cRight = olderAtAnchor(model, sex, yearIndexOf(model, y + 1), birthMs);

  let tLeft: number;
  let cLeft: number;
  if (birthMs > left) {
    // Birth happened inside this anchor interval: start from the exact knot.
    tLeft = birthMs;
    cLeft = Math.max(0, populationAt(model, birthMs) - 1);
  } else {
    tLeft = left;
    cLeft = olderAtAnchor(model, sex, yearIndexOf(model, y), birthMs);
  }

  const w = (t - tLeft) / (right - tLeft);
  return cLeft + (cRight - cLeft) * w;
}

export interface RankSnapshot {
  /** People alive at t born strictly before the person. */
  older: number;
  /** People alive at t born strictly after the person. */
  younger: number;
  /** Total living population at t (includes the person). */
  total: number;
  /** Seniority rank: oldest living person = #1. equals older + 1. */
  seniorityRank: number;
  /** Youth rank: youngest living person = #1. equals younger + 1. */
  youthRank: number;
  /** Share of the other living people who are older than the person (0..1). */
  olderShare: number;
  /** Share of the other living people who are younger than the person (0..1). */
  youngerShare: number;
}

export function rankAt(model: LocationModel, sex: Sex, birthMs: number, t: number): RankSnapshot {
  const total = populationAt(model, t);
  const older = clamp(olderThanAt(model, sex, birthMs, t), 0, Math.max(0, total - 1));
  const younger = Math.max(0, total - 1 - older);
  const others = Math.max(1, total - 1);
  return {
    older,
    younger,
    total,
    seniorityRank: older + 1,
    youthRank: younger + 1,
    olderShare: older / others,
    youngerShare: younger / others,
  };
}

export interface WorldLive {
  now: number;
  population: number;
  birthsThisYear: number;
  deathsThisYear: number;
  birthsToday: number;
  deathsToday: number;
  netToday: number;
  birthsPerSecond: number;
  deathsPerSecond: number;
  netPerSecond: number;
  birthsPerDay: number;
  deathsPerDay: number;
  netPerDay: number;
  yearProgress: number;
  year: number;
  daysInYear: number;
  dayProgress: number;
}

/** Live counter model for a location (the landing page uses World). */
export function liveStats(model: LocationModel, t: number): WorldLive {
  const year = new Date(t).getUTCFullYear();
  const yi = yearIndexOf(model, year);
  const start = jan1Ms(year);
  const end = jan1Ms(year + 1);
  const yearMs = end - start;
  const frac = clamp((t - start) / yearMs, 0, 1);
  const births = model.births[yi];
  const deaths = model.deaths[yi];

  const utcDate = new Date(t);
  const dayStart = Date.UTC(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), utcDate.getUTCDate());
  const dayFrac = clamp((t - dayStart) / MS_PER_DAY, 0, 1);
  const birthsPerDay = births * (MS_PER_DAY / yearMs);
  const deathsPerDay = deaths * (MS_PER_DAY / yearMs);
  const netPerDay = (births - deaths) * (MS_PER_DAY / yearMs);

  return {
    now: t,
    population: populationAt(model, t),
    birthsThisYear: births * frac,
    deathsThisYear: deaths * frac,
    birthsToday: birthsPerDay * dayFrac,
    deathsToday: deathsPerDay * dayFrac,
    netToday: netPerDay * dayFrac,
    birthsPerSecond: births / (yearMs / 1000),
    deathsPerSecond: deaths / (yearMs / 1000),
    netPerSecond: (births - deaths) / (yearMs / 1000),
    birthsPerDay,
    deathsPerDay,
    netPerDay,
    yearProgress: frac,
    year,
    daysInYear: Math.round(yearMs / MS_PER_DAY),
    dayProgress: dayFrac,
  };
}

/** Share of births in a year that belong to the selected sex. */
export function sexShareOfBirths(model: LocationModel, sex: Sex, yi: number): number {
  if (sex === "total") return 1;
  const male0 = model.male[yi][0];
  const female0 = model.female[yi][0];
  const share = male0 + female0 > 0 ? male0 / (male0 + female0) : 0.512;
  return sex === "male" ? share : 1 - share;
}

/** Births per second around the birth year for the selected location and sex. */
export function birthsPerSecondAt(model: LocationModel, sex: Sex, year: number): number {
  const yi = yearIndexOf(model, year);
  const a = jan1Ms(model.startYear + yi);
  const b = jan1Ms(model.startYear + yi + 1);
  return (model.births[yi] * sexShareOfBirths(model, sex, yi)) / ((b - a) / 1000);
}

/**
 * 95% interval half-width (in ranks) caused only by not knowing where inside
 * the recorded time window the birth happened. A birth time recorded to the
 * minute gives a 60 s window, a date-only entry gives an 86,400 s window.
 * The position inside the window is treated as uniform, so the central 95%
 * interval spans 0.95 * (births in the window), i.e. ±0.475 * births.
 */
export function timingUncertainty(model: LocationModel, sex: Sex, year: number, windowSeconds: number): number {
  return 0.475 * birthsPerSecondAt(model, sex, year) * windowSeconds;
}

/** Expected deaths per day among people older than the person (rank drift). */
export function olderDeathsPerDay(model: LocationModel, sex: Sex, birthMs: number, t: number): number {
  const now = olderThanAt(model, sex, birthMs, t);
  const later = olderThanAt(model, sex, birthMs, t + MS_PER_DAY);
  return Math.max(0, now - later);
}

/** Births on a calendar date in a location (uniform within the year). */
export function birthsOnDate(model: LocationModel, utcDateMs: number): number {
  const d = new Date(utcDateMs);
  const year = d.getUTCFullYear();
  const yi = yearIndexOf(model, year);
  const daysInYear = (jan1Ms(year + 1) - jan1Ms(year)) / MS_PER_DAY;
  return model.births[yi] / daysInYear;
}

/**
 * Integral of an annual flow series (births or deaths, indexed by calendar
 * year) between two instants, treating the flow as uniform within each year.
 */
export function cumulativeFlow(series: number[], startYear: number, fromMs: number, toMs: number): number {
  if (toMs <= fromMs) return 0;
  const lastYear = startYear + series.length - 1;
  const from = Math.max(fromMs, jan1Ms(startYear));
  if (toMs <= from) return 0;
  let total = 0;
  const firstYear = Math.max(startYear, new Date(from).getUTCFullYear());
  const last = Math.min(lastYear, new Date(toMs - 1).getUTCFullYear());
  for (let year = firstYear; year <= last; year++) {
    const yi = year - startYear;
    const a = jan1Ms(year);
    const b = jan1Ms(year + 1);
    const lo = Math.max(from, a);
    const hi = Math.min(toMs, b);
    if (hi > lo) total += series[yi] * ((hi - lo) / (b - a));
  }
  return total;
}

export interface TrajectoryPoint {
  t: number;
  label: string;
  rank: number;
}

/**
 * Seniority rank at each birthday since birth (or monthly for infants), plus
 * "Born" and "Now" anchors. Points before 1950 are skipped because the WPP
 * single-age series starts in 1950.
 */
export function buildTrajectory(model: LocationModel, sex: Sex, birthMs: number, now: number, maxPoints = 90): TrajectoryPoint[] {
  const modelStart = jan1Ms(model.startYear);
  const points: TrajectoryPoint[] = [];

  const push = (t: number, label: string) => {
    if (t < modelStart - MS_PER_DAY || t > now) return;
    points.push({ t, label, rank: rankAt(model, sex, birthMs, t).seniorityRank });
  };

  push(birthMs, "Born");

  const ageMs = now - birthMs;
  if (ageMs < MS_PER_YEAR) {
    // Infant: one point per completed month.
    const b = new Date(birthMs);
    for (let m = 1; m <= 11; m++) {
      const t = Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + m, b.getUTCDate(), b.getUTCHours(), b.getUTCMinutes());
      if (t >= now) break;
      push(t, `${m} mo`);
    }
  } else {
    const b = new Date(birthMs);
    const nowDate = new Date(now);
    let age = nowDate.getUTCFullYear() - b.getUTCFullYear();
    const step = age > 55 ? Math.ceil(age / 45) : 1; // keep charts light for the very old
    for (let k = step; k <= age; k += step) {
      const t = Date.UTC(b.getUTCFullYear() + k, b.getUTCMonth(), b.getUTCDate(), b.getUTCHours(), b.getUTCMinutes());
      if (t >= now - MS_PER_DAY * 2) break;
      push(t, String(k));
    }
  }

  push(now, "Now");
  // Guarantee monotone non-increasing ranks (floating point safety) and order.
  points.sort((a, b2) => a.t - b2.t);
  for (let i = 1; i < points.length; i++) {
    if (points[i].rank > points[i - 1].rank) points[i].rank = points[i - 1].rank;
  }
  if (points.length > maxPoints) {
    const stride = Math.ceil(points.length / maxPoints);
    const thinned = points.filter((_, i) => i % stride === 0);
    const last = points[points.length - 1];
    if (thinned[thinned.length - 1] !== last) thinned.push(last);
    return thinned;
  }
  return points;
}

export interface PyramidGroup {
  label: string;
  ageStart: number;
  male: number;
  female: number;
}

/**
 * Population by 5-year age group at time t, linearly interpolated between the
 * surrounding 1 July single-age structures.
 */
export function buildPyramid(model: LocationModel, t: number, groupSize = 5): PyramidGroup[] {
  const modelStart = jan1Ms(model.startYear);
  const tClamped = Math.max(modelStart, t);
  const year = new Date(tClamped).getUTCFullYear();
  const y = clamp(tClamped >= jul1Ms(year) ? year : year - 1, model.startYear, model.endYear - 1);
  const y0 = yearIndexOf(model, y);
  const y1 = yearIndexOf(model, y + 1);
  const w = clamp((tClamped - jul1Ms(y)) / (jul1Ms(y + 1) - jul1Ms(y)), 0, 1);

  const agePop = (age: number): { male: number; female: number } => ({
    male: (1 - w) * model.male[y0][age] + w * model.male[y1][age],
    female: (1 - w) * model.female[y0][age] + w * model.female[y1][age],
  });

  const groups: PyramidGroup[] = [];
  for (let start = 0; start < 100; start += groupSize) {
    let male = 0;
    let female = 0;
    for (let age = start; age < start + groupSize; age++) {
      const p = agePop(age);
      male += p.male;
      female += p.female;
    }
    groups.push({ label: groupSize === 1 ? String(start) : `${start}–${start + groupSize - 1}`, ageStart: start, male, female });
  }
  const open = agePop(100);
  groups.push({ label: "100+", ageStart: 100, male: open.male, female: open.female });
  return groups;
}

export interface MilestoneFacts {
  daysAlive: number;
  hoursAlive: number;
  orbits: number;
  leapDays: number;
  fullMoons: number;
  heartbeats: number;
  breaths: number;
  hoursSlept: number;
}

/** Calendar leap days strictly after the birth date and up to now (UTC dates). */
export function countLeapDaysBetween(birthMs: number, nowMs: number): number {
  let count = 0;
  const b = new Date(birthMs);
  const startYear = b.getUTCFullYear();
  const endYear = new Date(nowMs).getUTCFullYear();
  for (let y = startYear; y <= endYear; y++) {
    if (!(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) continue;
    // Feb 29 of year y, 00:00 UTC; use the birth instant's clock time as proxy.
    const leap = Date.UTC(y, 1, 29, b.getUTCHours(), b.getUTCMinutes(), b.getUTCSeconds());
    if (leap > birthMs && leap <= nowMs) count++;
  }
  return count;
}

export function milestoneFacts(birthMs: number, nowMs: number): MilestoneFacts {
  const elapsedMs = Math.max(0, nowMs - birthMs);
  const daysAlive = elapsedMs / MS_PER_DAY;
  return {
    daysAlive,
    hoursAlive: elapsedMs / MS_PER_HOUR,
    orbits: elapsedMs / MS_PER_YEAR,
    leapDays: countLeapDaysBetween(birthMs, nowMs),
    fullMoons: daysAlive / 29.530588853,
    heartbeats: daysAlive * 24 * 60 * 72, // illustrative: 72 beats per minute
    breaths: daysAlive * 24 * 60 * 16, // illustrative: 16 breaths per minute
    hoursSlept: daysAlive * 8, // illustrative: 8 hours a day
  };
}
