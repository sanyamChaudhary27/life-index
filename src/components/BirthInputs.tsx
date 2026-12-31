"use client";

import { useEffect, useMemo, useState } from "react";
import Combobox, { type ComboboxOption } from "./Combobox";
import { Clock } from "./Icons";
import type { CountryOption } from "@/lib/location-types";
import { SEX_OPTIONS } from "@/lib/location-types";
import {
  POPULAR_TIME_ZONES,
  allTimeZones,
  currentOffsetLabel,
  isValidTimeZone,
  zoneCity,
} from "@/lib/time";
import type { Sex } from "@/lib/engine";

export interface BirthValues {
  birthDate: string;
  /** "HH:MM" when provided, "" when left empty, null when the user says it is unknown. */
  birthTime: string | null;
  timeZone: string;
  countryId: number | null;
  sex: Sex;
}

export const EMPTY_BIRTH_VALUES: BirthValues = {
  birthDate: "",
  birthTime: "",
  timeZone: "",
  countryId: null,
  sex: "total",
};

/** Convert form state into the JSON payload the API expects. */
export function toBirthPayload(v: BirthValues) {
  return {
    birthDate: v.birthDate,
    birthTime: v.birthTime ? v.birthTime : null,
    timeZone: v.timeZone,
    countryId: v.countryId ?? 0,
    sex: v.sex,
  };
}

interface BirthInputsProps {
  value: BirthValues;
  onChange: (patch: Partial<BirthValues>) => void;
  countries: CountryOption[];
  /** When true and no time zone is selected yet, use the browser's zone. */
  autoDetectTimeZone?: boolean;
  disabled?: boolean;
  idPrefix?: string;
}

export default function BirthInputs({
  value,
  onChange,
  countries,
  autoDetectTimeZone = false,
  disabled = false,
  idPrefix = "birth",
}: BirthInputsProps) {
  const [maxDate, setMaxDate] = useState("2100-12-31");
  const [todayHint, setTodayHint] = useState("");

  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    setMaxDate(`${y}-${m}-${d}`);
    setTodayHint(`${y}-${m}-${d}`);
  }, []);

  useEffect(() => {
    if (!autoDetectTimeZone || value.timeZone) return;
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zone && isValidTimeZone(zone)) onChange({ timeZone: zone });
    } catch {
      // keep empty; user can pick manually
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDetectTimeZone, value.timeZone]);

  const countryOptions: ComboboxOption[] = useMemo(
    () =>
      countries.map((c) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.iso2 ? `${c.iso2}${c.iso3 ? ` · ${c.iso3}` : ""}` : undefined,
        keywords: `${c.iso3} ${c.iso2} ${(c.aliases ?? []).join(" ")}`,
      })),
    [countries],
  );

  const zoneOptions: ComboboxOption[] = useMemo(() => {
    const pinned = POPULAR_TIME_ZONES.map((z) => ({
      value: z.value,
      label: z.value,
      sublabel: `${z.label} · ${currentOffsetLabel(z.value)} · ${zoneCity(z.value)}`,
      keywords: `${z.label} ${z.hint}`,
    }));
    const pinnedSet = new Set(pinned.map((p) => p.value));
    const rest = allTimeZones()
      .filter((z) => !pinnedSet.has(z))
      .sort((a, b) => a.localeCompare(b))
      .map((z) => ({
        value: z,
        label: z,
        sublabel: currentOffsetLabel(z),
        keywords: `timezone tz ${z.replace(/_/g, " ")}`,
      }));
    return [...pinned, ...rest];
  }, []);

  const offsetHint = value.timeZone && isValidTimeZone(value.timeZone) ? currentOffsetLabel(value.timeZone) : null;
  const acceptedDate = maxDate === "2100-12-31" ? undefined : todayHint || undefined;

  return (
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      {/* Date of birth */}
      <div>
        <label className="field-label" htmlFor={`${idPrefix}-date`}>
          Date of birth
        </label>
        <input
          id={`${idPrefix}-date`}
          type="date"
          className="field"
          min="1900-01-01"
          max={acceptedDate}
          value={value.birthDate}
          onChange={(e) => onChange({ birthDate: e.target.value })}
          disabled={disabled}
          required
        />
      </div>

      {/* Time of birth */}
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label className="field-label !mb-0" htmlFor={`${idPrefix}-time`}>
            Time of birth <span className="font-medium normal-case tracking-normal text-fog-dim">(24-hour)</span>
          </label>
          {value.birthTime !== null ? (
            <button
              type="button"
              onClick={() => onChange({ birthTime: null })}
              className="text-[0.72rem] font-semibold text-fog transition-colors hover:text-gold-soft"
              disabled={disabled}
            >
              I don&apos;t know
            </button>
          ) : null}
        </div>

        {value.birthTime === null ? (
          <div className="flex min-h-[46px] items-center justify-between gap-3 rounded-[0.9rem] border border-dashed border-white/15 bg-black/25 px-3.5 py-2">
            <span className="text-sm text-fog">Unknown — placed within the birth day (±12 h)</span>
            <button
              type="button"
              onClick={() => onChange({ birthTime: "" })}
              className="shrink-0 text-xs font-bold text-gold-soft transition-colors hover:text-gold"
              disabled={disabled}
            >
              Add time
            </button>
          </div>
        ) : (
          <>
            <div className="relative">
              <input
                id={`${idPrefix}-time`}
                type="time"
                step={60}
                className="field"
                value={value.birthTime ?? ""}
                onChange={(e) => onChange({ birthTime: e.target.value })}
                disabled={disabled}
              />
            </div>
            <p className="mt-1.5 flex items-start gap-1.5 text-[0.72rem] leading-snug text-fog-dim">
              <Clock size={12} className="mt-[3px] shrink-0" />
              {value.birthTime
                ? "Birth records store the minute at best. We treat it as ±30 seconds."
                : "Leave blank if you don't know — we'll place you within your birth day."}
            </p>
          </>
        )}
      </div>

      {/* Country of birth */}
      <div>
        <label className="field-label" htmlFor={`${idPrefix}-country`}>
          Country of birth
        </label>
        <Combobox
          id={`${idPrefix}-country`}
          value={value.countryId ? String(value.countryId) : ""}
          onChange={(v) => onChange({ countryId: v ? Number(v) : null })}
          options={countryOptions}
          placeholder="Search 237 countries & areas"
          searchPlaceholder="Search country or ISO code…"
          disabled={disabled}
        />
      </div>

      {/* Time zone at birth */}
      <div>
        <label className="field-label" htmlFor={`${idPrefix}-tz`}>
          Time zone at your birthplace
        </label>
        <Combobox
          id={`${idPrefix}-tz`}
          value={value.timeZone}
          onChange={(v) => onChange({ timeZone: v })}
          options={zoneOptions}
          placeholder="Search time zones"
          searchPlaceholder="Search city, zone or UTC offset…"
          disabled={disabled}
        />
        <p className="mt-1.5 text-[0.72rem] leading-snug text-fog-dim">
          {offsetHint ? (
            <>
              At this zone the clock reads <span className="font-mono text-fog">{offsetHint}</span> today.
              {" "}We apply the historical daylight-saving rules in force when you were born.
            </>
          ) : (
            "The zone where you were born — it fixes the exact instant, including daylight saving."
          )}
        </p>
      </div>

      {/* Sex */}
      <div className="sm:col-span-2">
        <span className="field-label">Compare me with</span>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="radiogroup"
            aria-label="Compare me with"
            className="inline-flex w-fit rounded-full border border-white/10 bg-black/30 p-1"
          >
            {SEX_OPTIONS.map((opt) => {
              const active = value.sex === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange({ sex: opt.value })}
                  disabled={disabled}
                  className={`rounded-full px-4 py-1.5 text-[0.82rem] font-bold transition-all ${
                    active
                      ? "bg-gradient-to-br from-gold-soft to-gold text-[#1b1305] shadow-[0_6px_18px_-8px_rgba(243,186,99,0.7)]"
                      : "text-fog hover:text-cream"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-[0.72rem] leading-snug text-fog-dim sm:max-w-xs sm:text-right">
            Used only for your rankings. Choose <span className="text-fog">Everyone</span> if you&apos;d
            rather not compare by sex.
          </p>
        </div>
      </div>
    </div>
  );
}
