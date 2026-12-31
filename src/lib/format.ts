/** Formatting helpers shared by server and client components. */

const intFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatInt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return intFormatter.format(Math.round(n));
}

/** Format a float with fixed decimals and thousands separators. */
export function formatFixed(n: number, digits = 1): string {
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

/** 132503469 -> "132.5M", 8300678396 -> "8.30B", 12345 -> "12,345". */
export function formatCompact(n: number, digits = 2): string {
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${(n / 1e12).toFixed(digits)}T`;
  if (abs >= 1e9) return `${(n / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(digits)}M`;
  if (abs >= 1e4) return `${(n / 1e3).toFixed(1)}K`;
  return formatInt(n);
}

/** Adaptive: full number below 100k, compact above, for axis labels. */
export function formatAxisCount(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toFixed(abs >= 1e10 ? 1 : 2)}B`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(abs >= 1e7 ? 0 : 1)}M`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
  return String(Math.round(n));
}

/** 0.6312 -> "63.1%" (input is a fraction). */
export function formatShare(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** 0.6312 -> "63.1st" style ordinal (for a percentile 0..100). */
export function formatPercentile(fraction: number): string {
  const pct = Math.max(0, Math.min(100, fraction * 100));
  // "older than 63.2% of people alive" reads better than an ordinal; keep raw.
  return `${pct.toFixed(pct >= 10 ? 1 : 2)}%`;
}

export function formatSigned(n: number): string {
  const rounded = Math.round(n);
  if (rounded === 0) return "0";
  return rounded > 0 ? `+${formatInt(rounded)}` : `−${formatInt(Math.abs(rounded))}`;
}

/** "14:37:22" from a UTC instant in a zone. */
export function formatClockInZone(utcMs: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(utcMs));
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.hour}:${map.minute}:${map.second}`;
}
