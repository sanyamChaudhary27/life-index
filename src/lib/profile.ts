import "server-only";
import { getProfile, recordSnapshot, type MomentRow, type ProfileRow, type SnapshotRow } from "./db";
import type { Discovery } from "./discovery-types";
import { buildSnapshot, type BirthInput, type RankSnapshotData, type RankVariantKey } from "./snapshot";
import { dayKeyInZone } from "./time";

export interface PublicProfile {
  birthDate: string;
  birthTime: string | null;
  timeZone: string;
  countryId: number;
  countryName: string;
  sex: "total" | "male" | "female";
  updatedAt: string;
}

export function toPublicProfile(row: ProfileRow): PublicProfile {
  return {
    birthDate: row.birth_date,
    birthTime: row.birth_time,
    timeZone: row.time_zone,
    countryId: row.country_id,
    countryName: row.country_name,
    sex: row.sex,
    updatedAt: row.updated_at,
  };
}

export function profileToBirthInput(row: ProfileRow): BirthInput {
  return {
    birthDate: row.birth_date,
    birthTime: row.birth_time,
    timeZone: row.time_zone,
    countryId: row.country_id,
    sex: row.sex,
  };
}

export interface PublicSnapshotRow {
  day: string;
  capturedAt: number;
  seniorityRank: number;
  older: number;
  younger: number;
  worldPopulation: number;
}

export function toPublicSnapshot(row: SnapshotRow): PublicSnapshotRow {
  return {
    day: row.day,
    capturedAt: row.captured_at,
    seniorityRank: row.seniority_rank,
    older: row.older,
    younger: row.younger,
    worldPopulation: row.world_population,
  };
}

// ---------------------------------------------------------------------------
// Saved moments: named snapshots for particular past dates and occasions.
// ---------------------------------------------------------------------------

export interface MomentVariantStats {
  older: number;
  younger: number;
  total: number;
  seniorityRank: number;
  youthRank: number;
  olderShare: number;
  youngerShare: number;
  uncertainty95: number;
}

export type MomentVariants = Record<RankVariantKey, MomentVariantStats>;

export interface PublicMoment {
  identifier: string;
  occasion: string;
  note: string | null;
  /** Local calendar date at the birthplace (YYYY-MM-DD). */
  date: string;
  /** Local time of day used for the snapshot (HH:MM, 24h). */
  time: string;
  instantUtc: number;
  timeZone: string;
  countryId: number;
  countryName: string;
  sex: "total" | "male" | "female";
  ageYears: number;
  createdAt: string;
  variants: MomentVariants;
  /** Complete dashboard snapshot frozen at that instant (null only for legacy rows that could not be rebuilt). */
  detail: RankSnapshotData | null;
  /** Dynamic discoveries computed for that instant. */
  discoveries: Discovery[];
}

/** The JSON blob stored in `saved_moments.detail_json`. */
export interface MomentDetailPayload {
  snapshot: RankSnapshotData;
  discoveries: Discovery[];
}

function parseMomentDetail(raw: string | null): MomentDetailPayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<MomentDetailPayload>;
    if (!parsed || typeof parsed !== "object" || !parsed.snapshot) return null;
    return {
      snapshot: parsed.snapshot,
      discoveries: Array.isArray(parsed.discoveries) ? parsed.discoveries : [],
    };
  } catch {
    return null;
  }
}

export function toPublicMoment(row: MomentRow): PublicMoment {
  const detail = parseMomentDetail(row.detail_json);
  return {
    identifier: row.identifier,
    occasion: row.occasion,
    note: row.note,
    date: row.moment_date,
    time: row.moment_time,
    instantUtc: row.instant_utc,
    timeZone: row.time_zone,
    countryId: row.country_id,
    countryName: row.country_name,
    sex: row.sex,
    ageYears: row.age_years,
    createdAt: row.created_at,
    variants: JSON.parse(row.variants_json) as MomentVariants,
    detail: detail?.snapshot ?? null,
    discoveries: detail?.discoveries ?? [],
  };
}

/**
 * Build today's snapshot for a user and persist one tracked point per local
 * day. Returns null when the user has not saved birth details yet.
 */
export async function snapshotForUser(
  userId: string,
  now: number = Date.now(),
  persist = true,
): Promise<RankSnapshotData | null> {
  const row = await getProfile(userId);
  if (!row) return null;
  const snapshot = buildSnapshot(profileToBirthInput(row), now);
  if (persist) {
    const day = dayKeyInZone(now, row.time_zone);
    const v = snapshot.variants.world_total;
    await recordSnapshot(
      userId,
      day,
      {
        seniorityRank: v.seniorityRank,
        older: v.older,
        younger: v.younger,
        worldPopulation: snapshot.live.population,
      },
      now,
    );
  }
  return snapshot;
}
