import Link from "next/link";
import Reveal from "../Reveal";
import { ArrowRight } from "../Icons";

export default function FinalCta({ authed }: { authed: boolean }) {
  return (
    <section className="relative pb-24 pt-8 sm:pb-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="card relative overflow-hidden px-6 py-16 text-center sm:px-12 sm:py-24">
            {/* orbital decoration */}
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="h-[34rem] w-[34rem] rounded-full border border-white/[0.06] sm:h-[48rem] sm:w-[48rem]" />
              <div className="absolute inset-0 animate-orbit">
                <div className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold shadow-[0_0_24px_6px_rgba(243,186,99,0.55)]" />
              </div>
            </div>
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="h-[22rem] w-[22rem] rounded-full border border-white/[0.06] sm:h-[30rem] sm:w-[30rem]" />
              <div className="absolute inset-0 animate-orbit-reverse">
                <div className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint shadow-[0_0_20px_5px_rgba(99,230,195,0.5)]" />
              </div>
            </div>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.18),transparent_65%)]" />

            <div className="relative mx-auto max-w-2xl">
              <p className="eyebrow">Your move</p>
              <h2 className="mt-4 font-display text-[2.7rem] leading-[0.98] tracking-[-0.02em] text-cream sm:text-[4.2rem]">
                The world has 8.3 billion people.
                <br />
                <em className="italic text-gradient-gold">Find your place among them.</em>
              </h2>
              <p className="mx-auto mt-5 max-w-lg text-[1rem] leading-relaxed text-fog">
                One minute to find your place. A lifetime to watch it climb. Free to start, private by design.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {authed ? (
                  <Link href="/app" className="btn btn-primary !px-7 !py-3.5 text-[0.98rem]">
                    Open your dashboard <ArrowRight size={17} />
                  </Link>
                ) : (
                  <>
                    <Link href="/register" className="btn btn-primary !px-7 !py-3.5 text-[0.98rem]">
                      Find my place <ArrowRight size={17} />
                    </Link>
                    <Link href="/login" className="btn btn-ghost !px-6 !py-3.5 text-[0.98rem]">
                      I already have an account
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
