"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, ArrowRight, Eye, EyeOff, Loader } from "./Icons";

export default function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLogin = mode === "login";
  const switchHref = `${isLogin ? "/register" : "/login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  const passwordTooShort = !isLogin && password.length > 0 && password.length < 8;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (!isLogin && password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(isLogin ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isLogin ? { email, password } : { email, password, displayName }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }
      router.push(next || "/app");
      router.refresh();
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-fog-dim">
        <span className="h-px w-8 bg-gold/60" />
        {isLogin ? "Welcome back" : "Begin your index"}
      </div>
      <h1 className="mt-4 font-display text-[2.9rem] leading-[0.98] tracking-[-0.02em] text-cream sm:text-[3.4rem]">
        {isLogin ? (
          <>
            Your place is <em className="italic text-gradient-gold">still climbing.</em>
          </>
        ) : (
          <>
            Claim your place in the <em className="italic text-gradient-gold">story of us.</em>
          </>
        )}
      </h1>
      <p className="mt-4 text-[0.95rem] leading-relaxed text-fog">
        {isLogin
          ? "Sign in to pick up your live dashboard, tracked journey and saved birth details."
          : "Create a free account to save your rank, unlock the full dashboard and watch your place move."}
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        {!isLogin && (
          <div>
            <label className="field-label" htmlFor="auth-name">
              What should we call you?
            </label>
            <input
              id="auth-name"
              type="text"
              className="field"
              placeholder="e.g. Aanya"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
              maxLength={60}
              required
              disabled={loading}
            />
          </div>
        )}

        <div>
          <label className="field-label" htmlFor="auth-email">
            Email address
          </label>
          <input
            id="auth-email"
            type="email"
            className="field"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            disabled={loading}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="field-label !mb-0" htmlFor="auth-password">
              Password
            </label>
            {!isLogin && (
              <span className={`text-[0.72rem] ${passwordTooShort ? "text-rose" : "text-fog-dim"}`}>
                8+ characters
              </span>
            )}
          </div>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              className="field !pr-12"
              placeholder={isLogin ? "Your password" : "Create a strong password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-fog transition-colors hover:bg-white/[0.06] hover:text-cream"
              aria-label={showPassword ? "Hide password" : "Show password"}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-3 text-sm text-[#ffd3d9]"
          >
            <Alert size={17} className="mt-0.5 shrink-0 text-rose" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" className="btn btn-primary mt-2 w-full !py-3.5 text-[0.96rem]" disabled={loading}>
          {loading ? (
            <>
              <Loader size={17} /> {isLogin ? "Signing you in…" : "Creating your account…"}
            </>
          ) : (
            <>
              {isLogin ? "Sign in" : "Create my account"} <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-fog">
        {isLogin ? "New to Life Index? " : "Already have an account? "}
        <Link href={switchHref} className="font-bold text-gold-soft transition-colors hover:text-gold">
          {isLogin ? "Create a free account" : "Sign in instead"}
        </Link>
      </p>

      <p className="mt-8 text-center text-[0.72rem] leading-relaxed text-fog-dim">
        Life Index ranks are statistical estimates from UN World Population Prospects 2024 — not civil-registry
        records. Passwords are hashed, sessions live in secure cookies, and you can export or delete everything at any
        time.
      </p>
    </div>
  );
}
