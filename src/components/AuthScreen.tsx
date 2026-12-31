import Link from "next/link";
import AuthForm from "./AuthForm";
import Logo from "./Logo";
import MiniPulse from "./MiniPulse";
import { Check } from "./Icons";
import type { WorldLive } from "@/lib/engine";

const POINTS = [
  "Your live seniority rank among 8.3 billion people — world, country and sex",
  "A nanosecond age clock with an honest precision badge",
  "Your rank through life, the world on your birth day and humanity's age shape",
  "Daily tracking and a what-if studio for other dates, minutes and places",
];

export default function AuthScreen({
  mode,
  next,
  live,
}: {
  mode: "login" | "register";
  next?: string;
  live: WorldLive;
}) {
  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
      {/* Left: form */}
      <div className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="text-[0.82rem] font-semibold text-fog transition-colors hover:text-cream">
            ← Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-12">
          <AuthForm mode={mode} next={next} />
        </div>
      </div>

      {/* Right: visual panel */}
      <aside className="relative hidden overflow-hidden border-l border-white/[0.07] bg-[#070b15] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.18),transparent_62%)]" />
          <div className="absolute -bottom-32 -left-24 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(99,230,195,0.14),transparent_62%)]" />
          <div className="dotted-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
          <div className="absolute left-1/2 top-1/2 h-[40rem] w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.05]" />
          <div className="absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 animate-orbit rounded-full border border-white/[0.06]">
            <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold shadow-[0_0_18px_4px_rgba(243,186,99,0.5)]" />
          </div>
        </div>

        <div className="relative">
          <span className="chip">A quiet observatory for your one wild life</span>
        </div>

        <div className="relative max-w-md">
          <p className="font-display text-[2.7rem] leading-[1.02] tracking-[-0.02em] text-cream xl:text-[3.2rem]">
            You are one in <em className="italic text-gradient-gold">8.3 billion.</em>
            <br />
            But your place is <em className="italic text-gradient-mint">yours alone.</em>
          </p>
          <ul className="mt-8 space-y-3">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[0.9rem] leading-relaxed text-fog">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint/10 text-mint">
                  <Check size={12} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative max-w-md">
          <MiniPulse initial={live} />
          <p className="mt-3 text-[0.72rem] leading-relaxed text-fog-dim">
            Projected live from UN World Population Prospects 2024 annual flows. Estimates, honestly labelled.
          </p>
        </div>
      </aside>
    </div>
  );
}
