"use client";

import { useMemo, useState } from "react";
import {
  DISCOVERY_CATEGORIES,
  DISCOVERY_CATEGORY_LABEL,
  type Discovery,
  type DiscoveryCategory,
  type DiscoveryTone,
} from "@/lib/discovery-types";
import { ArrowRight, Sparkle } from "../Icons";

const TONES: Record<
  DiscoveryTone,
  { text: string; dot: string; chip: string; glow: string; hover: string; edge: string }
> = {
  gold: {
    text: "text-gradient-gold",
    dot: "bg-gold",
    chip: "border-gold/30 bg-gold/[0.08] text-gold-soft",
    glow: "bg-[radial-gradient(circle,rgba(243,186,99,0.2),transparent_65%)]",
    hover: "hover:border-gold/35 hover:bg-gold/[0.035]",
    edge: "from-gold/70",
  },
  mint: {
    text: "text-mint",
    dot: "bg-mint",
    chip: "border-mint/30 bg-mint/[0.07] text-mint",
    glow: "bg-[radial-gradient(circle,rgba(99,230,195,0.18),transparent_65%)]",
    hover: "hover:border-mint/35 hover:bg-mint/[0.035]",
    edge: "from-mint/70",
  },
  sky: {
    text: "text-sky",
    dot: "bg-sky",
    chip: "border-sky/30 bg-sky/[0.07] text-sky",
    glow: "bg-[radial-gradient(circle,rgba(134,210,255,0.18),transparent_65%)]",
    hover: "hover:border-sky/35 hover:bg-sky/[0.035]",
    edge: "from-sky/70",
  },
  rose: {
    text: "text-rose",
    dot: "bg-rose",
    chip: "border-rose/30 bg-rose/[0.07] text-rose",
    glow: "bg-[radial-gradient(circle,rgba(255,157,176,0.18),transparent_65%)]",
    hover: "hover:border-rose/35 hover:bg-rose/[0.035]",
    edge: "from-rose/70",
  },
};

function SurpriseIcon({ size = 15 }: { size?: number }) {
  return <Sparkle size={size} />;
}

function Kicker({ discovery, compact = false }: { discovery: Discovery; compact?: boolean }) {
  const tone = TONES[discovery.tone];
  return (
    <p className="flex items-center gap-2 text-[0.66rem] font-bold uppercase tracking-[0.17em] text-fog-dim">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} />
      <span className="truncate">{discovery.label}</span>
      {!compact && (
        <span className="hidden shrink-0 text-fog-dim/70 sm:inline">· {DISCOVERY_CATEGORY_LABEL[discovery.category]}</span>
      )}
    </p>
  );
}

/**
 * Full "whoa" deck for the dashboard: a featured discovery, category filters,
 * a shuffle button and a reveal-more grid of every finding.
 */
export function DiscoveriesDeck({ discoveries }: { discoveries: Discovery[] }) {
  const [category, setCategory] = useState<DiscoveryCategory | "all">("all");
  const [featuredId, setFeaturedId] = useState<string>(() => discoveries[0]?.id ?? "");
  const [showAll, setShowAll] = useState(false);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: discoveries.length };
    for (const d of discoveries) map[d.category] = (map[d.category] ?? 0) + 1;
    return map;
  }, [discoveries]);

  const filtered = useMemo(
    () => (category === "all" ? discoveries : discoveries.filter((d) => d.category === category)),
    [discoveries, category],
  );

  if (discoveries.length === 0) return null;

  const hero = filtered.find((d) => d.id === featuredId) ?? filtered[0];
  const others = filtered.filter((d) => d.id !== hero.id);
  const visibleOthers = showAll ? others : others.slice(0, 6);
  const hiddenCount = others.length - visibleOthers.length;
  const heroTone = TONES[hero.tone];
  const heroIndex = filtered.findIndex((d) => d.id === hero.id);

  function pickCategory(next: DiscoveryCategory | "all") {
    setCategory(next);
    setShowAll(false);
    const list = next === "all" ? discoveries : discoveries.filter((d) => d.category === next);
    const keep = list.find((d) => d.id === featuredId);
    if (!keep && list[0]) setFeaturedId(list[0].id);
  }

  function nextDiscovery() {
    if (filtered.length < 2) return;
    const idx = (heroIndex + 1 + filtered.length) % filtered.length;
    setFeaturedId(filtered[idx].id);
  }

  function surpriseMe() {
    if (filtered.length < 2) return;
    const pool = filtered.filter((d) => d.id !== hero.id);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      setFeaturedId(pick.id);
      setShowAll(false);
    }
  }

  return (
    <section
      id="discoveries"
      aria-labelledby="discoveries-title"
      className="card relative overflow-hidden p-6 sm:p-8 xl:col-span-12"
    >
      <div className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.13),transparent_65%)]" />
      <div className="pointer-events-none absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(99,230,195,0.1),transparent_65%)]" />

      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">Discoveries</p>
          <h2
            id="discoveries-title"
            className="mt-2 font-display text-[1.9rem] leading-[1.02] tracking-[-0.015em] text-cream sm:text-[2.3rem]"
          >
            Numbers that make you go <em className="italic text-gradient-gold">whoa.</em>
          </h2>
          <p className="mt-2.5 text-[0.88rem] leading-relaxed text-fog">
            Dynamic findings computed from your birth moment, your birth year and the billions of people alive with you —
            and they move as the world moves. Pick a card to feature it, filter by theme, or surprise yourself.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="chip">
            <Sparkle size={12} className="text-gold" /> {discoveries.length} live findings
          </span>
          <button
            type="button"
            id="discovery-surprise"
            onClick={surpriseMe}
            disabled={filtered.length < 2}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/[0.08] px-3.5 py-1.5 text-[0.76rem] font-bold text-gold-soft transition-colors hover:bg-gold/[0.16] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SurpriseIcon size={13} /> Surprise me
          </button>
        </div>
      </div>

      {/* Category filters */}
      <div className="relative mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter discoveries by theme">
        {DISCOVERY_CATEGORIES.filter((c) => c.value === "all" || counts[c.value]).map((c) => {
          const active = category === c.value;
          return (
            <button
              key={c.value}
              type="button"
              aria-pressed={active}
              onClick={() => pickCategory(c.value)}
              className={`rounded-full border px-3.5 py-1.5 text-[0.76rem] font-semibold transition-all ${
                active
                  ? "border-cream/30 bg-cream text-ink shadow-[0_8px_22px_-12px_rgba(246,242,233,0.6)]"
                  : "border-white/10 bg-white/[0.03] text-fog hover:border-white/25 hover:text-cream"
              }`}
            >
              {c.label}
              <span className={`num ml-1.5 text-[0.68rem] ${active ? "text-ink/60" : "text-fog-dim"}`}>
                {counts[c.value] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Featured discovery */}
      <div
        id="discovery-featured"
        data-discovery-id={hero.id}
        className="relative mt-5 overflow-hidden rounded-3xl border border-white/[0.08] bg-black/30 p-6 animate-fade-up sm:p-9"
        key={hero.id}
      >
        <div className={`pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full ${heroTone.glow}`} />
        <div className="dotted-grid pointer-events-none absolute inset-0 opacity-25" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

        <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <Kicker discovery={hero} />
            <p
              className={`mt-4 break-words font-display text-[2.3rem] leading-[0.96] tracking-[-0.015em] sm:text-[3.3rem] ${heroTone.text}`}
            >
              {hero.headline}
            </p>
            <p className="mt-5 max-w-2xl text-[0.98rem] leading-relaxed text-cream/90">{hero.body}</p>
            {hero.footnote && (
              <p className="mt-3 flex items-start gap-1.5 text-[0.72rem] leading-relaxed text-fog-dim">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-fog-dim" />
                {hero.footnote}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-end">
            <button
              type="button"
              id="discovery-next"
              onClick={nextDiscovery}
              disabled={filtered.length < 2}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-[0.8rem] font-bold text-cream transition-colors hover:border-white/30 hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next discovery <ArrowRight size={14} />
            </button>
            <span className="num text-[0.72rem] text-fog-dim">
              {heroIndex + 1} / {filtered.length}
            </span>
          </div>
        </div>

        {/* Dots */}
        <div className="relative mt-7 flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-4">
          {filtered.map((d, i) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setFeaturedId(d.id)}
              aria-label={`Feature discovery ${i + 1}: ${d.label}`}
              aria-current={d.id === hero.id}
              title={d.label}
              className={`h-1.5 rounded-full transition-all ${
                d.id === hero.id ? "w-7 bg-cream" : "w-3 bg-white/15 hover:bg-white/35"
              }`}
            />
          ))}
          <span className="ml-2 hidden text-[0.72rem] text-fog-dim sm:inline">
            Click a card below to feature it
          </span>
        </div>
      </div>

      {/* Grid of the rest */}
      {others.length > 0 && (
        <div className="relative mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleOthers.map((d) => (
            <button
              key={d.id}
              type="button"
              id={`discovery-card-${d.id}`}
              data-discovery-id={d.id}
              onClick={() => {
                setFeaturedId(d.id);
                document.getElementById("discovery-featured")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }}
              className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black/20 p-5 text-left transition-all ${TONES[d.tone].hover}`}
            >
              <span className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${TONES[d.tone].edge} to-transparent opacity-60`} />
              <Kicker discovery={d} compact />
              <p className={`mt-2.5 break-words font-display text-[1.5rem] leading-[1.02] ${TONES[d.tone].text}`}>
                {d.headline}
              </p>
              <p className="mt-2.5 text-[0.82rem] leading-relaxed text-fog">{d.body}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-[0.7rem] font-bold text-fog-dim transition-colors group-hover:text-cream">
                Feature this <ArrowRight size={11} />
              </span>
            </button>
          ))}
        </div>
      )}

      {hiddenCount > 0 && (
        <div className="relative mt-4 flex justify-center">
          <button
            type="button"
            id="discovery-show-all"
            onClick={() => setShowAll(true)}
            className="btn btn-ghost !px-5 !py-2.5 text-[0.84rem]"
          >
            <Sparkle size={14} /> Reveal {hiddenCount} more {hiddenCount === 1 ? "discovery" : "discoveries"}
          </button>
        </div>
      )}
    </section>
  );
}

/**
 * Compact grid of discoveries for the landing preview, what-if studio and
 * saved-moment dossiers.
 */
export function DiscoverySpotlight({
  discoveries,
  limit = 3,
  id,
  eyebrow = "Discoveries",
  title,
  intro,
  className = "",
  columnsClass = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  discoveries: Discovery[];
  limit?: number;
  id?: string;
  eyebrow?: string;
  title?: string;
  intro?: string;
  className?: string;
  columnsClass?: string;
}) {
  const items = discoveries.slice(0, limit);
  if (items.length === 0) return null;

  return (
    <div id={id} className={className}>
      {(title || intro) && (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            {title && (
              <h3 className="mt-1.5 font-display text-[1.6rem] leading-tight text-cream">{title}</h3>
            )}
            {intro && <p className="mt-1.5 max-w-2xl text-[0.82rem] leading-relaxed text-fog">{intro}</p>}
          </div>
        </div>
      )}
      <div className={`grid gap-3 ${columnsClass} ${title || intro ? "mt-4" : ""}`}>
        {items.map((d) => {
          const tone = TONES[d.tone];
          return (
            <article
              key={d.id}
              id={id ? `${id}-${d.id}` : undefined}
              data-discovery-id={d.id}
              className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black/25 p-5"
            >
              <div className={`pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full ${tone.glow}`} />
              <div className="relative">
                <Kicker discovery={d} compact />
                <p className={`mt-2.5 break-words font-display text-[1.55rem] leading-[1.02] ${tone.text}`}>
                  {d.headline}
                </p>
                <p className="mt-2.5 text-[0.83rem] leading-relaxed text-fog">{d.body}</p>
                {d.footnote && <p className="mt-2.5 text-[0.68rem] leading-relaxed text-fog-dim">{d.footnote}</p>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
