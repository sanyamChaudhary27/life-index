"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import BirthInputs, { EMPTY_BIRTH_VALUES, toBirthPayload, type BirthValues } from "../BirthInputs";
import { Alert, ArrowRight, Check, Clock, Globe, Loader, Lock } from "../Icons";
import type { CountryOption } from "@/lib/location-types";

const PERKS = [
  { icon: Clock, title: "Your live seniority rank", text: "Among the world, your country, and women or men — ticking as older generations pass." },
  { icon: Globe, title: "Your life in time", text: "The world on the day you arrived, the rank climb since, and the shape of humanity by age." },
  { icon: Check, title: "Daily tracking, saved moments & what-if studio", text: "One snapshot a day, bookmarks for past days that mattered, plus a playground for changing your date, minute or place." },
  { icon: Lock, title: "Private by design", text: "Your birth details are never public. No trackers, no data sales — export or delete everything anytime." },
];

export default function Onboarding({
  user,
  countries,
}: {
  user: { displayName: string; email: string };
  countries: CountryOption[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<BirthValues>(EMPTY_BIRTH_VALUES);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstName = (user.displayName || "friend").trim().split(/\s+/)[0];

  function patch(p: Partial<BirthValues>) {
    setValues((v) => ({ ...v, ...p }));
    if (error) setError(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError(null);
    if (!values.birthDate) {
      setError("Enter your date of birth.");
      return;
    }
    if (!values.countryId) {
      setError("Choose your country of birth.");
      return;
    }
    if (!values.timeZone) {
      setError("Choose the time zone of your birthplace.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toBirthPayload(values)),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "We couldn't save your birth details. Please try again.");
        setSaving(false);
        return;
      }
      router.refresh();
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start xl:gap-16">
        <div className="animate-fade-up lg:sticky lg:top-28">
          <span className="chip !border-mint/25 !bg-mint/[0.06] !text-mint">
            <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse-dot" /> Account created · one step left
          </span>
          <h1 className="mt-5 font-display text-[2.8rem] leading-[0.96] tracking-[-0.02em] text-cream sm:text-[3.6rem]">
            Let&apos;s find your place in time, <em className="italic text-gradient-gold">{firstName}.</em>
          </h1>
          <p className="mt-5 max-w-lg text-[1rem] leading-relaxed text-fog">
            Three details are all we need: when you were born, where, and the time zone on the clock at your
            birthplace. Everything else builds itself around that one instant.
          </p>

          <ul className="mt-8 space-y-4">
            {PERKS.map((p) => {
              const Icon = p.icon;
              return (
                <li key={p.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gold-soft">
                    <Icon size={17} />
                  </span>
                  <div>
                    <p className="text-[0.92rem] font-bold text-cream">{p.title}</p>
                    <p className="mt-0.5 text-[0.85rem] leading-relaxed text-fog">{p.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-8 max-w-md text-[0.78rem] leading-relaxed text-fog-dim">
            Why we ask for a time zone: 14:37 in Kolkata and 14:37 in New York are different moments in the universe.
            The IANA rules let us apply the exact offset — including daylight saving — that was in force that day.
          </p>
        </div>

        <form onSubmit={onSubmit} className="card relative overflow-hidden p-6 animate-fade-up sm:p-8" noValidate style={{ animationDelay: "120ms" }}>
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.15),transparent_65%)]" />
          <div className="relative flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Your birth details</p>
              <h2 className="mt-1.5 font-display text-[1.8rem] leading-none text-cream">The moment you arrived</h2>
            </div>
            <span className="chip hidden sm:inline-flex">
              <Lock size={12} className="text-mint" /> Private
            </span>
          </div>

          <div className="relative mt-7">
            <BirthInputs value={values} onChange={patch} countries={countries} autoDetectTimeZone disabled={saving} idPrefix="onboard" />
          </div>

          {error && (
            <div
              role="alert"
              className="relative mt-5 flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-3 text-sm text-[#ffd3d9]"
            >
              <Alert size={17} className="mt-0.5 shrink-0 text-rose" />
              <span>{error}</span>
            </div>
          )}

          <div className="relative mt-7 flex flex-col gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[0.76rem] leading-relaxed text-fog-dim">
              You can change these anytime from your account. If you learn your birth minute later, add it there too.
            </p>
            <button type="submit" className="btn btn-primary shrink-0 sm:!px-6" disabled={saving}>
              {saving ? (
                <>
                  <Loader size={16} /> Placing you…
                </>
              ) : (
                <>
                  Show me my place <ArrowRight size={17} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
