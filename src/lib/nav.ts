/** Only allow internal, single-slash redirect targets (no open redirects). */
export function safeNext(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return undefined;
  if (value.length > 200) return undefined;
  return value;
}
