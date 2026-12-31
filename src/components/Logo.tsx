import Link from "next/link";

/** Life Index mark: a point of light held inside two intersecting orbits. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id="li-grad-a" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE3B0" />
          <stop offset="0.5" stopColor="#F3BA63" />
          <stop offset="1" stopColor="#63E6C3" />
        </linearGradient>
        <radialGradient id="li-grad-b" cx="0.5" cy="0.5" r="0.5">
          <stop stopColor="#FFF6E4" />
          <stop offset="0.45" stopColor="#F3BA63" />
          <stop offset="1" stopColor="#F3BA63" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="17.5" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <ellipse cx="20" cy="20" rx="17.5" ry="7.2" stroke="url(#li-grad-a)" strokeWidth="1.5" transform="rotate(-28 20 20)" />
      <ellipse cx="20" cy="20" rx="17.5" ry="7.2" stroke="url(#li-grad-a)" strokeWidth="1.1" opacity="0.5" transform="rotate(38 20 20)" />
      <circle cx="20" cy="20" r="8" fill="url(#li-grad-b)" opacity="0.55" />
      <circle cx="20" cy="20" r="3.2" fill="#FFF1D6" />
    </svg>
  );
}

export default function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="Life Index home">
      <LogoMark className="h-9 w-9 transition-transform duration-500 group-hover:rotate-[18deg]" />
      {!compact && (
        <span className="font-display text-[1.7rem] leading-none tracking-[-0.01em] text-cream">
          Life<span className="ml-1.5 italic text-gradient-gold">Index</span>
        </span>
      )}
    </Link>
  );
}
