"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import BirthInputs, { toBirthPayload, type BirthValues } from "../BirthInputs";
import { Alert, ArrowRight, Bookmark, Check, Database, Download, Key, Loader, Lock, Trash, UserIcon } from "../Icons";
import type { CountryOption } from "@/lib/location-types";
import type { PublicProfile } from "@/lib/profile";

interface Notice {
  tone: "ok" | "err";
  text: string;
}

function NoticeBox({ notice }: { notice: Notice }) {
  return (
    <div
      role={notice.tone === "err" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
        notice.tone === "ok"
          ? "border-mint/30 bg-mint/[0.07] text-[#c9f7eb]"
          : "border-rose/30 bg-rose/[0.08] text-[#ffd3d9]"
      }`}
    >
      {notice.tone === "ok" ? (
        <Check size={17} className="mt-0.5 shrink-0 text-mint" />
      ) : (
        <Alert size={17} className="mt-0.5 shrink-0 text-rose" />
      )}
      <span>{notice.text}</span>
    </div>
  );
}

export default function AccountClient({
  profile,
  user,
  countries,
  stats,
}: {
  profile: PublicProfile;
  user: { displayName: string; email: string; createdAt: string };
  countries: CountryOption[];
  stats: { daysTracked: number; momentsSaved: number };
}) {
  const router = useRouter();

  // ---------- Birth details ----------
  const [values, setValues] = useState<BirthValues>({
    birthDate: profile.birthDate,
    birthTime: profile.birthTime ?? null,
    timeZone: profile.timeZone,
    countryId: profile.countryId,
    sex: profile.sex,
  });
  const [savingBirth, setSavingBirth] = useState(false);
  const [birthNotice, setBirthNotice] = useState<Notice | null>(null);

  const baseline = JSON.stringify({
    birthDate: profile.birthDate,
    birthTime: profile.birthTime ?? null,
    timeZone: profile.timeZone,
    countryId: profile.countryId,
    sex: profile.sex,
  });
  const birthDirty = JSON.stringify(toBirthPayload(values)) !== baseline;

  function patchBirth(p: Partial<BirthValues>) {
    setValues((v) => ({ ...v, ...p }));
    if (birthNotice) setBirthNotice(null);
  }

  async function saveBirth(e: React.FormEvent) {
    e.preventDefault();
    if (savingBirth) return;
    setBirthNotice(null);
    if (!values.birthDate) {
      setBirthNotice({ tone: "err", text: "Enter your date of birth." });
      return;
    }
    if (!values.countryId) {
      setBirthNotice({ tone: "err", text: "Choose your country of birth." });
      return;
    }
    if (!values.timeZone) {
      setBirthNotice({ tone: "err", text: "Choose the time zone of your birthplace." });
      return;
    }
    setSavingBirth(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toBirthPayload(values)),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBirthNotice({ tone: "err", text: data.error ?? "We couldn't save your birth details. Please try again." });
        return;
      }
      setBirthNotice({
        tone: "ok",
        text: "Birth details saved. Your dashboard, age clock and place have been recomputed.",
      });
      router.refresh();
    } catch {
      setBirthNotice({ tone: "err", text: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setSavingBirth(false);
    }
  }

  // ---------- Display name ----------
  const [name, setName] = useState(user.displayName);
  const [savingName, setSavingName] = useState(false);
  const [nameNotice, setNameNotice] = useState<Notice | null>(null);
  const nameDirty = name.trim() !== user.displayName;

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (savingName) return;
    setNameNotice(null);
    if (!name.trim()) {
      setNameNotice({ tone: "err", text: "Your name can't be empty." });
      return;
    }
    setSavingName(true);
    try {
      const res = await fetch("/api/account/name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNameNotice({ tone: "err", text: data.error ?? "We couldn't update your name." });
        return;
      }
      setNameNotice({ tone: "ok", text: "Name updated." });
      router.refresh();
    } catch {
      setNameNotice({ tone: "err", text: "We couldn't reach the server. Try again." });
    } finally {
      setSavingName(false);
    }
  }

  // ---------- Password ----------
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<Notice | null>(null);

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (savingPassword) return;
    setPasswordNotice(null);
    if (newPassword.length < 8) {
      setPasswordNotice({ tone: "err", text: "Use at least 8 characters for your new password." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordNotice({ tone: "err", text: "The new passwords don't match." });
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setPasswordNotice({ tone: "err", text: data.error ?? "We couldn't update your password." });
        return;
      }
      setPasswordNotice({
        tone: "ok",
        text: data.message ?? "Password updated. Other devices have been signed out.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setPasswordNotice({ tone: "err", text: "We couldn't reach the server. Try again." });
    } finally {
      setSavingPassword(false);
    }
  }

  // ---------- Delete account ----------
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    if (deleting) return;
    setDeleteError(null);
    if (deleteConfirm.trim() !== "DELETE") {
      setDeleteError("Type DELETE exactly to confirm.");
      return;
    }
    if (!deletePassword) {
      setDeleteError("Enter your password to confirm.");
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword, confirmation: deleteConfirm }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDeleteError(data.error ?? "We couldn't delete your account. Please try again.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError("We couldn't reach the server. Try again.");
      setDeleting(false);
    }
  }

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8 sm:pt-10">
      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Account</p>
          <h1 className="mt-2.5 font-display text-[2.4rem] leading-[0.98] tracking-[-0.02em] text-cream sm:text-[3rem]">
            Your details, <em className="italic text-gradient-gold">your rules.</em>
          </h1>
          <p className="mt-2.5 text-[0.86rem] text-fog">
            Signed in as <span className="font-semibold text-cream">{user.email}</span> · member since {memberSince}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="chip">
            <Database size={12} className="text-mint" /> {stats.daysTracked} tracked{" "}
            {stats.daysTracked === 1 ? "day" : "days"}
          </span>
          {stats.momentsSaved > 0 && (
            <span className="chip">
              <Bookmark size={12} className="text-gold" /> {stats.momentsSaved} saved{" "}
              {stats.momentsSaved === 1 ? "moment" : "moments"}
            </span>
          )}
          <span className="chip">
            <Lock size={12} className="text-gold" /> Private profile
          </span>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        {/* ---------- Birth details ---------- */}
        <section className="card relative overflow-hidden p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.13),transparent_65%)]" />
          <div className="relative">
            <p className="eyebrow">Birth details</p>
            <h2 className="mt-2 font-display text-[1.9rem] leading-none text-cream sm:text-[2.1rem]">
              The moment you arrived
            </h2>
            <p className="mt-3 max-w-2xl text-[0.9rem] leading-relaxed text-fog">
              These details drive every number in your dashboard. Update them whenever you learn something more
              precise — for example if you discover your birth minute later.
            </p>
          </div>

          <form onSubmit={saveBirth} className="relative mt-6" noValidate>
            <BirthInputs
              value={values}
              onChange={patchBirth}
              countries={countries}
              disabled={savingBirth}
              idPrefix="account"
            />

            {birthDirty && (
              <p className="mt-5 rounded-2xl border border-gold/25 bg-gold/[0.06] px-4 py-3 text-[0.8rem] leading-relaxed text-gold-soft/95">
                Changing your birth date, time, time zone, country or comparison group changes every rank, so your
                tracked snapshot history will restart from today and your saved moments will be cleared.
              </p>
            )}

            {birthNotice && (
              <div className="mt-5">
                <NoticeBox notice={birthNotice} />
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[0.76rem] leading-relaxed text-fog-dim">
                Last updated{" "}
                {new Date(profile.updatedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
                . Nothing here is shown to other people.
              </p>
              <button
                type="submit"
                className="btn btn-primary shrink-0 !px-6"
                disabled={savingBirth || !birthDirty}
              >
                {savingBirth ? (
                  <>
                    <Loader size={16} /> Saving…
                  </>
                ) : (
                  <>
                    Save birth details <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {/* Left column: name + password */}
          <div className="space-y-4">
            {/* Name */}
            <section className="card p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gold-soft">
                  <UserIcon size={18} />
                </span>
                <div>
                  <p className="eyebrow">Profile</p>
                  <h2 className="mt-0.5 text-[1.1rem] font-bold text-cream">What we call you</h2>
                </div>
              </div>

              <form onSubmit={saveName} className="mt-5" noValidate>
                <label className="field-label" htmlFor="acc-name">
                  Display name
                </label>
                <input
                  id="acc-name"
                  type="text"
                  className="field"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameNotice) setNameNotice(null);
                  }}
                  maxLength={60}
                  autoComplete="name"
                  disabled={savingName}
                />
                <p className="mt-1.5 text-[0.74rem] text-fog-dim">
                  Shown only to you, in your dashboard greeting.
                </p>
                {nameNotice && (
                  <div className="mt-4">
                    <NoticeBox notice={nameNotice} />
                  </div>
                )}
                <div className="mt-5 flex justify-end">
                  <button type="submit" className="btn btn-ghost !px-5 !py-2.5 text-[0.86rem]" disabled={savingName || !nameDirty}>
                    {savingName ? <Loader size={15} /> : <Check size={15} />} Save name
                  </button>
                </div>
              </form>
            </section>

            {/* Password */}
            <section className="card p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gold-soft">
                  <Key size={18} />
                </span>
                <div>
                  <p className="eyebrow">Security</p>
                  <h2 className="mt-0.5 text-[1.1rem] font-bold text-cream">Change your password</h2>
                </div>
              </div>

              <form onSubmit={savePassword} className="mt-5 space-y-4" noValidate>
                <div>
                  <label className="field-label" htmlFor="acc-current-pw">
                    Current password
                  </label>
                  <input
                    id="acc-current-pw"
                    type="password"
                    className="field"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    disabled={savingPassword}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="acc-new-pw">
                      New password
                    </label>
                    <input
                      id="acc-new-pw"
                      type="password"
                      className="field"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="8+ characters"
                      disabled={savingPassword}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="acc-confirm-pw">
                      Confirm new password
                    </label>
                    <input
                      id="acc-confirm-pw"
                      type="password"
                      className="field"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      disabled={savingPassword}
                    />
                  </div>
                </div>
                {passwordNotice && <NoticeBox notice={passwordNotice} />}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[0.74rem] leading-relaxed text-fog-dim">
                    Changing your password signs out every other device.
                  </p>
                  <button
                    type="submit"
                    className="btn btn-ghost shrink-0 !px-5 !py-2.5 text-[0.86rem]"
                    disabled={savingPassword || !currentPassword || !newPassword}
                  >
                    {savingPassword ? <Loader size={15} /> : <Key size={15} />} Update password
                  </button>
                </div>
              </form>
            </section>
          </div>

          {/* Right column: data & privacy */}
          <section className="card p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gold-soft">
                <Database size={18} />
              </span>
              <div>
                <p className="eyebrow">Data &amp; privacy</p>
                <h2 className="mt-0.5 text-[1.1rem] font-bold text-cream">Your data, in your hands</h2>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-[0.86rem] leading-relaxed text-fog">
              <div className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
                <span>Account</span>
                <span className="text-right font-semibold text-cream">{user.email}</span>
              </div>
              <div className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
                <span>Stored about you</span>
                <span className="text-right font-semibold text-cream">
                  Profile + {stats.daysTracked} daily {stats.daysTracked === 1 ? "snapshot" : "snapshots"}
                  {stats.momentsSaved > 0
                    ? ` + ${stats.momentsSaved} saved ${stats.momentsSaved === 1 ? "moment" : "moments"}`
                    : ""}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
                <span>Tracking &amp; analytics</span>
                <span className="text-right font-semibold text-cream">None</span>
              </div>
              <div className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
                <span>Password storage</span>
                <span className="text-right font-semibold text-cream">bcrypt hash</span>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/[0.07] bg-black/20 p-4">
              <p className="text-[0.88rem] font-bold text-cream">Export everything</p>
              <p className="mt-1.5 text-[0.8rem] leading-relaxed text-fog">
                Download a JSON file with your account, birth details, every tracked snapshot and your saved moments.
                No lock-in, no waiting period.
              </p>
              <a href="/api/account/export" className="btn btn-ghost mt-4 w-full !py-2.5 text-[0.86rem]" download>
                <Download size={16} /> Download my data (JSON)
              </a>
            </div>

            <div className="mt-4 rounded-2xl border border-rose/20 bg-rose/[0.04] p-4">
              <p className="flex items-center gap-2 text-[0.88rem] font-bold text-[#ffc2cb]">
                <Trash size={16} className="text-rose" /> Delete account
              </p>
              <p className="mt-1.5 text-[0.8rem] leading-relaxed text-fog">
                Permanently removes your account, birth details, tracked snapshots, saved moments and sessions. This
                cannot be undone.
              </p>

              {!deleteOpen ? (
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="mt-4 w-full rounded-full border border-rose/35 bg-rose/[0.08] px-4 py-2.5 text-[0.86rem] font-bold text-rose transition-colors hover:bg-rose/[0.16]"
                >
                  Delete my account…
                </button>
              ) : (
                <form onSubmit={deleteAccount} className="mt-4 space-y-3" noValidate>
                  <div>
                    <label className="field-label !text-[#ffc2cb]/80" htmlFor="del-password">
                      Confirm your password
                    </label>
                    <input
                      id="del-password"
                      type="password"
                      className="field"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      autoComplete="current-password"
                      disabled={deleting}
                    />
                  </div>
                  <div>
                    <label className="field-label !text-[#ffc2cb]/80" htmlFor="del-confirm">
                      Type <span className="font-mono text-rose">DELETE</span> to confirm
                    </label>
                    <input
                      id="del-confirm"
                      type="text"
                      className="field !font-mono"
                      value={deleteConfirm}
                      onChange={(e) => setDeleteConfirm(e.target.value)}
                      placeholder="DELETE"
                      autoComplete="off"
                      spellCheck={false}
                      disabled={deleting}
                    />
                  </div>
                  {deleteError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose/[0.08] px-4 py-3 text-sm text-[#ffd3d9]"
                    >
                      <Alert size={17} className="mt-0.5 shrink-0 text-rose" />
                      <span>{deleteError}</span>
                    </div>
                  )}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteOpen(false);
                        setDeleteError(null);
                        setDeletePassword("");
                        setDeleteConfirm("");
                      }}
                      className="btn btn-ghost flex-1 !py-2.5 text-[0.86rem]"
                      disabled={deleting}
                    >
                      Keep my account
                    </button>
                    <button
                      type="submit"
                      className="flex-1 rounded-full border border-rose/50 bg-rose/20 px-4 py-2.5 text-[0.86rem] font-bold text-[#ffd3d9] transition-colors hover:bg-rose/30 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={deleting || deleteConfirm.trim() !== "DELETE" || !deletePassword}
                    >
                      {deleting ? "Deleting…" : "Permanently delete"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
