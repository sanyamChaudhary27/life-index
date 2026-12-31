"use client";

/** Pill-shaped segmented control shared by rank switches and moment dossiers. */
export default function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex max-w-full rounded-full border border-white/10 bg-black/30 p-1"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`truncate rounded-full px-3 py-1.5 text-[0.76rem] font-bold transition-all ${
              active
                ? "bg-gradient-to-br from-gold-soft to-gold text-[#1b1305] shadow-[0_6px_18px_-8px_rgba(243,186,99,0.7)]"
                : "text-fog hover:text-cream"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
