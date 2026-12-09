"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import Logo, { SkyLineMark } from "@/components/site/Logo";

type Field = "name" | "email" | "phone" | "password" | "confirm";

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <path
        d="M3.5 6.5h17v11h-17zM4 7l8 6 8-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <rect x="4.5" y="10" width="15" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <circle cx="12" cy="8" r="3.6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4.8 20c.7-3.4 3.6-5.4 7.2-5.4s6.5 2 7.2 5.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <path
        d="M6.5 3.8h3l1.4 3.6-2 1.4a12 12 0 0 0 6.3 6.3l1.4-2 3.6 1.4v3c0 1.2-1 2.2-2.2 2.1C11.4 19 5 12.6 4.4 6c-.1-1.2.9-2.2 2.1-2.2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AuthPanel() {
  const search = useSearchParams();
  const [flipped, setFlipped] = useState(search.get("mode") === "register");
  const [form, setForm] = useState<Record<Field, string>>({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [remember, setRemember] = useState(true);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetRef, setResetRef] = useState<string | null>(null);

  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skyline_email");
      if (saved) {
        setForm((current) => ({ ...current, email: saved }));
        setForgotEmail(saved);
      }
    } catch {
      // Storage can be blocked. The form still works.
    }
  }, []);

  useLayoutEffect(() => {
    const face = flipped ? backRef.current : frontRef.current;
    if (!face) return;
    const update = () => setHeight(face.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(face);
    return () => observer.disconnect();
  }, [flipped]);

  function update(field: Field, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function flip(next: boolean) {
    if (next === flipped) return;
    setError(null);
    setShowPassword(false);
    setShowConfirm(false);
    setFlipped(next);
  }

  function validateLogin(): string | null {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      return "Enter a valid email address.";
    }
    if (form.password.length < 8) {
      return "The password needs at least 8 characters.";
    }
    return null;
  }

  function validateRegister(): string | null {
    if (form.name.trim().length < 2) return "Enter your full name.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      return "Enter a valid email address.";
    }
    if (form.password.length < 8) return "Use 8 or more characters for the password.";
    if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return "Use at least one letter and one number in the password.";
    }
    if (form.password !== form.confirm) return "The two passwords do not match.";
    if (!terms) return "Accept the fare rules and privacy notice to continue.";
    return null;
  }

  async function signIn(event: FormEvent) {
    event.preventDefault();
    const problem = validateLogin();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not sign you in.");
        return;
      }
      try {
        if (remember) localStorage.setItem("skyline_email", form.email.trim());
        else localStorage.removeItem("skyline_email");
      } catch {
        // Ignore storage errors.
      }
      window.location.assign("/account");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signUp(event: FormEvent) {
    event.preventDefault();
    const problem = validateRegister();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not create the account.");
        return;
      }
      try {
        localStorage.setItem("skyline_email", form.email.trim());
      } catch {
        // Ignore storage errors.
      }
      window.location.assign("/account");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function sendReset(event: FormEvent) {
    event.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(forgotEmail.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Password reset",
          email: forgotEmail.trim(),
          topic: "Account access",
          message: `Password reset requested for ${forgotEmail.trim()}. Please verify the account owner before a reset.`,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not send the request.");
        return;
      }
      setResetRef(data.request.id);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleTilt(event: React.MouseEvent) {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: Number((-y * 3.2).toFixed(2)), y: Number((x * 4.2).toFixed(2)) });
  }

  const sceneStyle: CSSProperties = {
    height: height ? `${height}px` : undefined,
    "--rx": `${tilt.x}deg`,
    "--ry": `${tilt.y}deg`,
  } as CSSProperties;

  const inputClass = "field";

  return (
    <section className="auth-photo auth-photo--night">
      <div className="auth-glow auth-glow--one" aria-hidden />
      <div className="auth-glow auth-glow--two" aria-hidden />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Logo light />
          <Link
            href="/"
            className="btn btn-outline-light px-3.5 py-2 text-[11px] backdrop-blur"
          >
            <span aria-hidden>←</span>
            Back to website
          </Link>
        </div>

        <div className="grid flex-1 items-center gap-8 py-7 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12 lg:py-10">
          <div className="order-2 max-w-lg text-ivory lg:order-1">
            <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[#7FE7FF]">
              <span className="h-px w-7 bg-[#00D4FF]/70" />
              SkyMiles member portal
            </p>
            <h1 className="mt-4 font-display text-[34px] leading-[1.06] sm:text-5xl">
              The world is
              <span className="block italic text-[#BFEFFF]">closer than you think.</span>
            </h1>
            <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-[#A9BED1]">
              One secure account for fares, seats and boarding passes. Sign in
              to manage every trip and collect SkyMiles on each flight.
            </p>

            <ul className="mt-7 space-y-3">
              {[
                ["Saved passengers", "Checkout faster with passport details on file."],
                ["All trips in one place", "Bookings, seats and e-tickets, always ready."],
                ["Points that add up", "Earn on every fare, from Silver to Platinum."],
              ].map(([title, text]) => (
                <li key={title} className="flex gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#00D4FF]/35 bg-[#00D4FF]/10 text-[11px] text-[#7FE7FF]">
                    ✓
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium text-white/90">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-[#A9BED1]/80">
                      {text}
                    </span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-5 text-[11px] text-[#A9BED1]/70">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00D4FF]" />
                Encrypted session
              </span>
              <span>Karachi · Lahore · Islamabad</span>
            </div>
          </div>

          <div className="order-1 w-full lg:order-2">
            <div
              ref={sceneRef}
              className="flip-scene"
              style={sceneStyle}
              onMouseMove={handleTilt}
              onMouseLeave={() => setTilt({ x: 0, y: 0 })}
            >
              <div className="flip-inner" data-flipped={flipped}>
                {/* Sign in */}
                <div
                  ref={frontRef}
                  className="flip-face flip-front auth-card"
                  inert={flipped || undefined}
                  aria-hidden={flipped}
                >
                  <div className="p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-[#7FE7FF]">
                          <SkyLineMark light size={26} />
                          SkyLine Airways
                        </span>
                        <h2 className="mt-3 font-display text-[26px] text-white">
                          Welcome back
                        </h2>
                        <p className="mt-1 text-[12px] text-[#A9BED1]">
                          Sign in to continue to your account.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={signIn} className="mt-5 space-y-3.5" noValidate>
                      <label className="block">
                        <span className="auth-label">Email address</span>
                        <span className="auth-input block">
                          <span className="auth-input__icon">
                            <MailIcon />
                          </span>
                          <input
                            type="email"
                            value={form.email}
                            onChange={(event) => update("email", event.target.value)}
                            className={inputClass}
                            placeholder="Enter your email"
                            autoComplete="email"
                            required
                          />
                        </span>
                      </label>

                      <label className="block">
                        <span className="auth-label">Password</span>
                        <span className="auth-input block">
                          <span className="auth-input__icon">
                            <LockIcon />
                          </span>
                          <input
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={(event) => update("password", event.target.value)}
                            className={`${inputClass} pr-16`}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((value) => !value)}
                            className="auth-reveal"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            aria-pressed={showPassword}
                          >
                            {showPassword ? "Hide" : "Show"}
                          </button>
                        </span>
                      </label>

                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <label className="flex cursor-pointer items-center gap-2 text-[#A9BED1]">
                          <input
                            type="checkbox"
                            checked={remember}
                            onChange={(event) => setRemember(event.target.checked)}
                            className="h-3.5 w-3.5 accent-[#00D4FF]"
                          />
                          Remember me
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotEmail(form.email);
                            setError(null);
                            setResetRef(null);
                            setForgot(true);
                          }}
                          className="font-medium text-[#7FE7FF] hover:underline"
                        >
                          Forgot password?
                        </button>
                      </div>

                      {error && (
                        <p role="alert" className="auth-alert">
                          {error}
                        </p>
                      )}

                      <button type="submit" disabled={busy} className="auth-submit">
                        {busy ? (
                          <>
                            <span className="spinner spinner--navy" />
                            Signing in…
                          </>
                        ) : (
                          "Sign in"
                        )}
                      </button>
                    </form>

                    <p className="mt-4 text-center text-[11.5px] text-[#A9BED1]">
                      New to SkyLine?{" "}
                      <button
                        type="button"
                        onClick={() => flip(true)}
                        className="font-semibold text-[#7FE7FF] hover:underline"
                      >
                        Create an account
                      </button>
                    </p>
                  </div>
                </div>

                {/* Create account */}
                <div
                  ref={backRef}
                  className="flip-face flip-back auth-card"
                  inert={!flipped || undefined}
                  aria-hidden={!flipped}
                >
                  <div className="p-6 sm:p-7">
                    <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-[#7FE7FF]">
                      <SkyLineMark light size={26} />
                      Join SkyMiles
                    </span>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-[26px] text-white">
                          Create your account
                        </h2>
                        <p className="mt-1 text-[12px] text-[#A9BED1]">
                          Book faster and start earning points today.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={signUp} className="mt-4 space-y-3" noValidate>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="auth-label">Full name</span>
                          <span className="auth-input block">
                            <span className="auth-input__icon">
                              <UserIcon />
                            </span>
                            <input
                              value={form.name}
                              onChange={(event) => update("name", event.target.value)}
                              className={inputClass}
                              placeholder="Your full name"
                              autoComplete="name"
                              required
                            />
                          </span>
                        </label>
                        <label className="block">
                          <span className="auth-label">Phone</span>
                          <span className="auth-input block">
                            <span className="auth-input__icon">
                              <PhoneIcon />
                            </span>
                            <input
                              value={form.phone}
                              onChange={(event) => update("phone", event.target.value)}
                              className={inputClass}
                              placeholder="+92 300 1234567"
                              autoComplete="tel"
                              inputMode="tel"
                            />
                          </span>
                        </label>
                      </div>

                      <label className="block">
                        <span className="auth-label">Email address</span>
                        <span className="auth-input block">
                          <span className="auth-input__icon">
                            <MailIcon />
                          </span>
                          <input
                            type="email"
                            value={form.email}
                            onChange={(event) => update("email", event.target.value)}
                            className={inputClass}
                            placeholder="Enter your email"
                            autoComplete="email"
                            required
                          />
                        </span>
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="auth-label">Password</span>
                          <span className="auth-input block">
                            <span className="auth-input__icon">
                              <LockIcon />
                            </span>
                            <input
                              type={showPassword ? "text" : "password"}
                              value={form.password}
                              onChange={(event) => update("password", event.target.value)}
                              className={`${inputClass} pr-16`}
                              placeholder="8+ characters"
                              autoComplete="new-password"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((value) => !value)}
                              className="auth-reveal"
                              aria-label={showPassword ? "Hide password" : "Show password"}
                              aria-pressed={showPassword}
                            >
                              {showPassword ? "Hide" : "Show"}
                            </button>
                          </span>
                        </label>
                        <label className="block">
                          <span className="auth-label">Confirm password</span>
                          <span className="auth-input block">
                            <span className="auth-input__icon">
                              <LockIcon />
                            </span>
                            <input
                              type={showConfirm ? "text" : "password"}
                              value={form.confirm}
                              onChange={(event) => update("confirm", event.target.value)}
                              className={`${inputClass} pr-16`}
                              placeholder="Repeat password"
                              autoComplete="new-password"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirm((value) => !value)}
                              className="auth-reveal"
                              aria-label={showConfirm ? "Hide password" : "Show password"}
                              aria-pressed={showConfirm}
                            >
                              {showConfirm ? "Hide" : "Show"}
                            </button>
                          </span>
                        </label>
                      </div>

                      <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-relaxed text-[#A9BED1]">
                        <input
                          type="checkbox"
                          checked={terms}
                          onChange={(event) => setTerms(event.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 accent-[#00D4FF]"
                        />
                        <span>
                          I accept the{" "}
                          <Link href="/help#refunds" className="text-[#7FE7FF] hover:underline">
                            fare rules
                          </Link>{" "}
                          and privacy notice.
                        </span>
                      </label>

                      {error && (
                        <p role="alert" className="auth-alert">
                          {error}
                        </p>
                      )}

                      <button type="submit" disabled={busy} className="auth-submit">
                        {busy ? (
                          <>
                            <span className="spinner spinner--navy" />
                            Creating account…
                          </>
                        ) : (
                          "Create account"
                        )}
                      </button>
                    </form>

                    <p className="mt-4 text-center text-[11.5px] text-[#A9BED1]">
                      Already a member?{" "}
                      <button
                        type="button"
                        onClick={() => flip(false)}
                        className="font-semibold text-[#7FE7FF] hover:underline"
                      >
                        Sign in
                      </button>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-[10.5px] text-[#A9BED1]/60">
          <p>© {new Date().getFullYear()} SkyLine Airways</p>
          <div className="flex gap-4">
            <Link href="/help" className="hover:text-white">
              Help centre
            </Link>
            <Link href="/help#baggage" className="hover:text-white">
              Baggage
            </Link>
            <Link href="/status" className="hover:text-white">
              Flight status
            </Link>
          </div>
        </div>
      </div>

      {forgot && (
        <div className="auth-dialog-backdrop" role="presentation">
          <div
            className="auth-card auth-card--dialog w-full max-w-md p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#7FE7FF]">
                  Account access
                </p>
                <h2 id="reset-title" className="mt-1 font-display text-2xl text-white">
                  Reset your password
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setForgot(false)}
                className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#A9BED1] transition hover:border-[#00D4FF]/50 hover:text-white"
                aria-label="Close reset dialog"
              >
                Close
              </button>
            </div>

            {resetRef ? (
              <div className="mt-4 rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-4 py-3 text-[12.5px] leading-relaxed text-[#BFEFFF]">
                Request {resetRef} is open. Our team will verify the account and
                contact {forgotEmail}. Password reset by email is not enabled on
                this server.
              </div>
            ) : (
              <form onSubmit={sendReset} className="mt-4 space-y-3.5" noValidate>
                <label className="block">
                  <span className="auth-label">Email address</span>
                  <span className="auth-input block">
                    <span className="auth-input__icon">
                      <MailIcon />
                    </span>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(event) => setForgotEmail(event.target.value)}
                      className={inputClass}
                      placeholder="Enter your account email"
                      autoComplete="email"
                      required
                    />
                  </span>
                </label>

                {error && (
                  <p role="alert" className="auth-alert">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={busy} className="auth-submit">
                  {busy ? (
                    <>
                      <span className="spinner spinner--navy" />
                      Sending…
                    </>
                  ) : (
                    "Send reset request"
                  )}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => setForgot(false)}
              className="mt-4 w-full text-center text-[11.5px] font-medium text-[#7FE7FF] hover:underline"
            >
              ← Back to sign in
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
