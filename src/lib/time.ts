/**
 * Time-zone helpers that work identically in Node and in the browser, built on
 * the IANA time zone database via Intl. No external API is needed: the rules
 * (including historical offsets and daylight saving transitions) ship with the
 * JavaScript runtime's ICU data.
 */

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(0);
    return true;
  } catch {
    return false;
  }
}

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: string;
}

export function getZonedParts(utcMs: number, timeZone: string): ZonedParts {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "long",
    hourCycle: "h23",
  });
  const parts = dtf.formatToParts(new Date(utcMs));
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = Number(map.hour) === 24 ? 0 : Number(map.hour);
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour,
    minute: Number(map.minute),
    second: Number(map.second),
    weekday: map.weekday,
  };
}

/** Offset of `timeZone` from UTC at instant `utcMs`, in milliseconds (east positive). */
export function getTimeZoneOffsetMs(timeZone: string, utcMs: number): number {
  const p = getZonedParts(utcMs, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/**
 * Convert a civil date/time in an IANA time zone to a UTC instant.
 * `date` is YYYY-MM-DD and `time` is HH:MM (24h). Runs the standard fixed-point
 * iteration so DST transitions resolve to the offset in effect at the result.
 * Ambiguous times (clocks going back) resolve to the earlier occurrence;
 * nonexistent times (spring-forward gaps) land just after the gap.
 */
export function zonedTimeToUtcMs(date: string, time: string, timeZone: string): number {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const tm = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dm || !tm) throw new Error("Invalid date or time");
  const year = Number(dm[1]);
  const month = Number(dm[2]);
  const day = Number(dm[3]);
  const hour = Number(tm[1]);
  const minute = Number(tm[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    throw new Error("Invalid date or time");
  }
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  let utc = guess - getTimeZoneOffsetMs(timeZone, guess);
  utc = guess - getTimeZoneOffsetMs(timeZone, utc);
  utc = guess - getTimeZoneOffsetMs(timeZone, utc);
  return utc;
}

/** Human label for an offset in ms: "UTC+05:30", "UTC−04:00", "UTC+05:53:28". */
export function formatOffset(offsetMs: number): string {
  const totalSeconds = Math.round(offsetMs / 1000);
  const sign = totalSeconds < 0 ? "−" : "+";
  const abs = Math.abs(totalSeconds);
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (s !== 0) return `UTC${sign}${pad(h)}:${pad(m)}:${pad(s)}`;
  return `UTC${sign}${pad(h)}:${pad(m)}`;
}

/** Current offset label for a zone, e.g. "UTC+05:30". */
export function currentOffsetLabel(timeZone: string, at: number = Date.now()): string {
  return formatOffset(getTimeZoneOffsetMs(timeZone, at));
}

/** "14 May 1995" in the given zone. */
export function formatDateInZone(utcMs: number, timeZone: string, withWeekday = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: withWeekday ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(utcMs));
}

/** "14:37" in the given zone. */
export function formatTimeInZone(utcMs: number, timeZone: string): string {
  const p = getZonedParts(utcMs, timeZone);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

/** "YYYY-MM-DD" of an instant in a zone, used as a daily snapshot key. */
export function dayKeyInZone(utcMs: number, timeZone: string): string {
  const p = getZonedParts(utcMs, timeZone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** "Asia/Kolkata" -> "Kolkata" for compact display. */
export function zoneCity(timeZone: string): string {
  const parts = timeZone.split("/");
  return parts[parts.length - 1].replace(/_/g, " ");
}

/** A curated list of zones for quick picking, with readable names. */
export const POPULAR_TIME_ZONES: { value: string; label: string; hint: string }[] = [
  { value: "Asia/Kolkata", label: "India Standard Time", hint: "Asia/Kolkata · UTC+05:30" },
  { value: "Asia/Dhaka", label: "Bangladesh Standard Time", hint: "Asia/Dhaka · UTC+06:00" },
  { value: "Asia/Karachi", label: "Pakistan Standard Time", hint: "Asia/Karachi · UTC+05:00" },
  { value: "Asia/Dubai", label: "Gulf Standard Time", hint: "Asia/Dubai · UTC+04:00" },
  { value: "Asia/Singapore", label: "Singapore Standard Time", hint: "Asia/Singapore · UTC+08:00" },
  { value: "Asia/Shanghai", label: "China Standard Time", hint: "Asia/Shanghai · UTC+08:00" },
  { value: "Asia/Tokyo", label: "Japan Standard Time", hint: "Asia/Tokyo · UTC+09:00" },
  { value: "Europe/London", label: "United Kingdom", hint: "Europe/London · GMT/BST" },
  { value: "Europe/Paris", label: "Central European Time", hint: "Europe/Paris · CET/CEST" },
  { value: "Africa/Lagos", label: "West Africa Time", hint: "Africa/Lagos · UTC+01:00" },
  { value: "Africa/Johannesburg", label: "South Africa Standard Time", hint: "Africa/Johannesburg · UTC+02:00" },
  { value: "America/New_York", label: "US Eastern Time", hint: "America/New_York · EST/EDT" },
  { value: "America/Chicago", label: "US Central Time", hint: "America/Chicago · CST/CDT" },
  { value: "America/Denver", label: "US Mountain Time", hint: "America/Denver · MST/MDT" },
  { value: "America/Los_Angeles", label: "US Pacific Time", hint: "America/Los_Angeles · PST/PDT" },
  { value: "America/Sao_Paulo", label: "Brasília Time", hint: "America/Sao_Paulo · UTC−03:00" },
  { value: "Australia/Sydney", label: "Australian Eastern Time", hint: "Australia/Sydney · AEST/AEDT" },
  { value: "Pacific/Auckland", label: "New Zealand Time", hint: "Pacific/Auckland · NZST/NZDT" },
  { value: "UTC", label: "Coordinated Universal Time", hint: "UTC · UTC+00:00" },
];

/** All IANA zones known to the runtime, sorted. */
export function allTimeZones(): string[] {
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
    if (intl.supportedValuesOf) {
      const zones = intl.supportedValuesOf("timeZone");
      if (Array.isArray(zones) && zones.length > 0) return zones;
    }
  } catch {
    // fall through
  }
  return POPULAR_TIME_ZONES.map((z) => z.value).filter((v) => v !== "UTC").concat(["UTC"]);
}
