"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import { ArrowRight, Close, Menu } from "./Icons";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#precision", label: "Precision" },
  { href: "/#data", label: "Data" },
  { href: "/methodology", label: "Methodology" },
];

export default function SiteHeader({ authed = false }: { authed?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? "border-b border-white/[0.07] bg-ink/80 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[0.86rem] font-semibold text-fog transition-colors hover:text-cream"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {authed ? (
            <Link href="/app" className="btn btn-primary !px-5 !py-2.5">
              Open dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-2.5 text-[0.86rem] font-semibold text-fog transition-colors hover:text-cream"
              >
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary !px-5 !py-2.5">
                Find my place <ArrowRight size={16} />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-cream md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <Close size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.07] bg-ink/95 px-5 pb-6 pt-4 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-[0.98rem] font-semibold text-cream/90 transition-colors hover:bg-white/5"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5">
            {authed ? (
              <Link href="/app" onClick={() => setOpen(false)} className="btn btn-primary w-full">
                Open dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link href="/register" onClick={() => setOpen(false)} className="btn btn-primary w-full">
                  Find my place <ArrowRight size={16} />
                </Link>
                <Link href="/login" onClick={() => setOpen(false)} className="btn btn-ghost w-full">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
