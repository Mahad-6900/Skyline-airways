"use client";

import { useState } from "react";
import Logo from "@/components/site/Logo";

export default function AdminLogin() {
  const [email, setEmail] = useState("admin@skylineairways.com");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Sign in failed.");
        return;
      }
      if (data.user.role !== "admin") {
        setError("This account is not an admin.");
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid overflow-hidden rounded-[26px] border border-ink/10 bg-white shadow-[0_40px_90px_-55px_rgba(7,24,46,0.7)] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="dash-band relative p-7 text-ivory sm:p-10">
          <div className="relative z-10">
            <Logo light />
            <p className="mt-8 flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-gold">
              <span className="h-px w-6 bg-gold/70" />
              Staff operations
            </p>
            <h1 className="mt-3 max-w-sm font-display text-3xl leading-tight sm:text-4xl">
              The bridge of SkyLine Airways.
            </h1>
            <p className="mt-3 max-w-sm text-[12.5px] leading-relaxed text-ivory/60">
              Bookings, seat inventory, promotions and guest support in one
              desk. Every action is checked against your admin role.
            </p>

            <ul className="mt-8 space-y-3 text-[12px] text-ivory/60">
              {[
                "Live booking and revenue overview",
                "Promotions with instant on/off control",
                "Support requests and guest accounts",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="grid h-6 w-6 place-items-center rounded-full border border-white/15 bg-white/5 text-[10px] text-gold">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-10 flex items-center gap-3 border-t border-white/10 pt-5 text-[10.5px] uppercase tracking-[0.2em] text-ivory/35">
              <span className="h-1.5 w-1.5 rounded-full bg-gold/80" />
              Authorised staff access only
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <p className="text-[10px] uppercase tracking-[0.24em] text-brand/70">
            Admin access
          </p>
          <h2 className="mt-1 font-display text-2xl">Sign in to the desk</h2>

          <form onSubmit={submit} className="mt-5 space-y-3.5">
            <label>
              <span className="field-label">Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field"
                autoComplete="username"
                required
              />
            </label>
            <label>
              <span className="field-label">Password</span>
              <span className="relative block">
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="field pr-14"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow((value) => !value)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-ink/45 hover:text-brand"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? "Hide" : "Show"}
                </button>
              </span>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn btn-primary w-full py-3"
            >
              {busy ? (
                <>
                  <span className="spinner" />
                  Signing in…
                </>
              ) : (
                "Sign in to the desk"
              )}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-dashed border-ink/15 bg-[#E8F6FD] p-4 text-[11.5px] leading-relaxed text-ink/60">
            Staff access is limited to approved accounts.
            <span className="mt-1 block text-[10.5px] text-ink/40">
              Admin credentials are set in the server environment with
              ADMIN_EMAIL and ADMIN_PASSWORD.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
