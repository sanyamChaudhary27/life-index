"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { ChevronDown, Compass, Home, LogOut, UserIcon } from "./Icons";
import type { SessionUser } from "@/lib/auth";

const NAV = [
  { href: "/app", label: "Dashboard", icon: Home },
  { href: "/app/explore", label: "Explore", icon: Compass },
  { href: "/app/account", label: "Account", icon: UserIcon },
  { href: "/methodology", label: "Methodology", icon: null },
];

export default function AppHeader({ user }: { user: Pick<SessionUser, "displayName" | "email"> }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  const initial = (user.displayName || user.email || "?").trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-ink/75 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-8">
          <Logo href="/app" />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="App">
            {NAV.map((item) => {
              const active =
                item.href === "/app"
                  ? pathname === "/app"
                  : item.href === "/methodology"
                    ? pathname === "/methodology"
                    : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.86rem] font-semibold transition-colors ${
                    active ? "bg-white/[0.08] text-cream" : "text-fog hover:bg-white/[0.04] hover:text-cream"
                  }`}
                >
                  {Icon && <Icon size={15} />}
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile / tablet nav */}
          <nav className="flex items-center gap-1 lg:hidden" aria-label="App mobile">
            {NAV.slice(0, 3).map((item) => {
              const active =
                item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  title={item.label}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-white/[0.1] text-cream" : "text-fog hover:bg-white/[0.05] hover:text-cream"
                  }`}
                >
                  {Icon && <Icon size={17} />}
                </Link>
              );
            })}
          </nav>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-3 text-sm font-semibold text-cream transition-colors hover:bg-white/[0.08]"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-gold-soft to-gold text-[0.78rem] font-extrabold text-[#1b1305]">
                {initial}
              </span>
              <span className="hidden max-w-[10rem] truncate sm:inline">{user.displayName || "Account"}</span>
              <ChevronDown size={15} className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+0.5rem)] w-64 overflow-hidden rounded-2xl border border-white/10 bg-[#0c111d]/95 p-1.5 shadow-2xl backdrop-blur-xl"
              >
                <div className="px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-cream">{user.displayName}</p>
                  <p className="truncate text-xs text-fog">{user.email}</p>
                </div>
                <div className="hairline my-1" />
                <Link
                  href="/app/account"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-cream/90 transition-colors hover:bg-white/[0.06]"
                >
                  <UserIcon size={16} /> Account &amp; birth details
                </Link>
                <Link
                  href="/app/explore"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-cream/90 transition-colors hover:bg-white/[0.06]"
                >
                  <Compass size={16} /> What-if studio
                </Link>
                <Link
                  href="/methodology"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-cream/90 transition-colors hover:bg-white/[0.06]"
                >
                  <span className="inline-block h-4 w-4 text-center font-display text-base italic leading-4 text-gold">i</span>{" "}
                  Methodology
                </Link>
                <div className="hairline my-1" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={signOut}
                  disabled={signingOut}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-rose transition-colors hover:bg-rose/10 disabled:opacity-60"
                >
                  <LogOut size={16} /> {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
