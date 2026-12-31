import "server-only";
import { countMoments, createMoment, deleteMoment, getProfile, listMoments } from "./db";
import { jan1Ms } from "./engine";
import { discoveriesForSnapshot } from "./insights";
import { getWorld } from "./model";
import {
  profileToBirthInput,
  toPublicMoment,
  type MomentDetailPayload,
  type MomentVariants,
  type PublicMoment,
} from "./profile";
import { BirthInFutureError, buildSnapshot, resolveBirthInstant, type RankVariantKey } from "./snapshot";
import { zonedTimeToUtcMs } from "./time";

export const MAX_MOMENTS_PER_USER = 200;
export const DEFAULT_MOMENT_TIME = "12:00";

export type SaveMomentResult = { ok: true; moment: PublicMoment } | { ok: false; error: string };

const VARIANT_KEYS: RankVariantKey[] = [
  "world_total",
  "world_male",
  "world_female",
  "country_total",
  "country_male",
  "country_female",
];

function isRealCalendarDate(date: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
}

function formatCalendarDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

/**
 * Save a named snapshot of where the user stood on a particular past date.
 * The date and time are local to the user's birthplace time zone. When no time
 * is supplied, midday (12:00) is used so the snapshot sits in the middle of the day.
 */
export async function saveMomentForUser(
  userId: string,
  input: { occasion: string; note: string | null; date: string; time: string | null },
  now: number = Date.now(),
): Promise<SaveMomentResult> {
  const profile = await getProfile(userId);
  if (!profile) return { ok: false, error: "Add your birth details before saving a moment." };

  if (!isRealCalendarDate(input.date)) {
    return { ok: false, error: "That date doesn't exist — pick a real day." };
  }

  const time = input.time ?? DEFAULT_MOMENT_TIME;
  let instant: number;
  try {
    instant = zonedTimeToUtcMs(input.date, time, profile.time_zone);
  } catch {
    return { ok: false, error: "We couldn't understand that date and time. Please check it and try again." };
  }

  const birthInput = profileToBirthInput(profile);
  let birthInstant: number;
  try {
    birthInstant = resolveBirthInstant(birthInput);
  } catch {
    return {
      ok: false,
      error: "Your saved birth details look incomplete — update them in Account and try again.",
    };
  }

  if (instant < birthInstant) {
    const birthLabel = formatCalendarDate(profile.birth_date);
    return {
      ok: false,
      error: profile.birth_time
        ? `That moment is before you were born. Pick a time after ${profile.birth_time} on ${birthLabel}.`
        : `That moment is before you were born. Pick a date on or after ${birthLabel}.`,
    };
  }

  const modelStartYear = getWorld().startYear;
  if (instant < jan1Ms(modelStartYear)) {
    return {
      ok: false,
      error: `Our population records begin in ${modelStartYear} — pick a moment from ${modelStartYear} onward.`,
    };
  }

  if (instant > now + 60_000) {
    return {
      ok: false,
      error: "That moment is still in the future. Pick a date and time that have already happened.",
    };
  }

  if ((await countMoments(userId)) >= MAX_MOMENTS_PER_USER) {
    return {
      ok: false,
      error: `You've saved ${MAX_MOMENTS_PER_USER} moments — that's the limit for now. Remove one to make room for another.`,
    };
  }

  let snapshot;
  try {
    // Full snapshot (including trajectory, pyramid, live flows and milestones)
    // so the saved moment carries every dashboard statistic.
    snapshot = buildSnapshot(birthInput, instant);
  } catch (error) {
    if (error instanceof BirthInFutureError) {
      return { ok: false, error: "That moment is before you were born. Pick a later date." };
    }
    throw error;
  }

  const variants = {} as MomentVariants;
  for (const key of VARIANT_KEYS) {
    const v = snapshot.variants[key];
    variants[key] = {
      older: v.older,
      younger: v.younger,
      total: v.total,
      seniorityRank: v.seniorityRank,
      youthRank: v.youthRank,
      olderShare: v.olderShare,
      youngerShare: v.youngerShare,
      uncertainty95: v.uncertainty95,
    };
  }

  const detail: MomentDetailPayload = {
    snapshot,
    discoveries: discoveriesForSnapshot(snapshot, "then"),
  };

  const row = await createMoment(userId, {
    occasion: input.occasion,
    note: input.note,
    date: input.date,
    time,
    instantUtc: instant,
    timeZone: profile.time_zone,
    countryId: profile.country_id,
    countryName: snapshot.birth.countryName,
    sex: profile.sex,
    ageYears: snapshot.birth.ageYears,
    variantsJson: JSON.stringify(variants),
    detailJson: JSON.stringify(detail),
  });

  return { ok: true, moment: toPublicMoment(row) };
}

/**
 * List a user's saved moments with their full frozen dossiers. Rows saved
 * before full dossiers existed are rebuilt on read from their stored instant
 * (valid because birth details are unchanged — changing them clears moments).
 */
export async function listPublicMoments(userId: string, limit = MAX_MOMENTS_PER_USER): Promise<PublicMoment[]> {
  const rows = await listMoments(userId, limit);
  const missing = rows.some((r) => !r.detail_json);
  const profile = missing ? await getProfile(userId) : undefined;
  return rows.map((row) => {
    if (row.detail_json || !profile) return toPublicMoment(row);
    try {
      const snapshot = buildSnapshot(profileToBirthInput(profile), row.instant_utc);
      const detail: MomentDetailPayload = {
        snapshot,
        discoveries: discoveriesForSnapshot(snapshot, "then"),
      };
      return toPublicMoment({ ...row, detail_json: JSON.stringify(detail) });
    } catch (error) {
      console.error("moment hydration failed", error);
      return toPublicMoment(row);
    }
  });
}

export async function removeMoment(userId: string, identifier: string): Promise<boolean> {
  return deleteMoment(userId, identifier);
}
