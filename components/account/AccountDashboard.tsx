"use client";

import Link from "next/link";
import { useState } from "react";
import { money, prettyDate, todayIso } from "@/lib/format";

type PublicUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  points: number;
  createdAt: string;
  savedPassengers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    dob: string;
    gender: string;
    nationality: string;
    passport?: string;
    passportExpiry?: string;
  }>;
};

type AccountBooking = {
  pnr: string;
  surname: string;
  status: string;
  fareLabel: string;
  seatIds: string[];
  amounts: { total: number };
  flight: {
    code: string;
    from: string;
    to: string;
    date: string;
    depart: string;
    arrive: string;
    terminal: string;
    gate: string;
  };
  passengers: Array<{ id: string; firstName: string; lastName: string }>;
};

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "bookings", label: "My bookings" },
  { key: "passengers", label: "Saved passengers" },
  { key: "settings", label: "Account settings" },
];

function tierOf(points: number): string {
  if (points >= 5000) return "Platinum";
  if (points >= 1000) return "Gold";
  return "Silver";
}

export default function AccountDashboard({
  user,
  bookings,
}: {
  user: PublicUser;
  bookings: AccountBooking[];
}) {
  const [tab, setTab] = useState("overview");
  const [current, setCurrent] = useState(user);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone });
  const [pax, setPax] = useState({
    firstName: "",
    lastName: "",
    dob: "",
    gender: "Female",
    nationality: "Pakistan",
    passport: "",
    passportExpiry: "",
  });

  const upcoming = bookings.filter(
    (booking) =>
      booking.status !== "cancelled" && booking.flight.date >= todayIso(),
  );
  const past = bookings.filter(
    (booking) =>
      booking.status === "cancelled" || booking.flight.date < todayIso(),
  );

  async function patch(body: Record<string, unknown>, success: string) {
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not save the change.");
        return;
      }
      setCurrent(data.user);
      setProfile({ name: data.user.name, phone: data.user.phone });
      setNotice(success);
    } catch {
      setError("Network error. Please try again.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/");
  }

  function bookingCard(booking: AccountBooking) {
    const canCheckIn =
      booking.status === "confirmed" && booking.flight.date >= todayIso();
    return (
      <div
        key={booking.pnr}
        className="rounded-2xl border border-ink/8 bg-white p-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-ink/40">
              {booking.flight.code} · {prettyDate(booking.flight.date)}
            </p>
            <p className="mt-1 font-display text-xl">
              {booking.flight.from} → {booking.flight.to}
            </p>
            <p className="mt-0.5 text-[11.5px] text-ink/50">
              {booking.flight.depart}–{booking.flight.arrive} · {booking.fareLabel} ·
              seats {booking.seatIds.join(", ")}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] ${
              booking.status === "cancelled"
                ? "bg-red-50 text-red-600"
                : booking.status === "checked-in"
                  ? "bg-brand/10 text-brand"
                  : "bg-gold/15 text-[#7f5f22]"
            }`}
          >
            {booking.status}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-ink/5 pt-3 text-[11.5px]">
          <span className="font-mono text-ink/60">{booking.pnr}</span>
          <span className="text-ink/45">{money(booking.amounts.total)}</span>
          <div className="ml-auto flex flex-wrap gap-2">
            {booking.status !== "cancelled" && (
              <a
                href={`/api/ticket/${booking.pnr}`}
                className="text-brand hover:underline"
                download
              >
                PDF
              </a>
            )}
            {canCheckIn && (
              <Link
                href={`/check-in?pnr=${booking.pnr}&surname=${booking.surname}`}
                className="text-brand hover:underline"
              >
                Check in
              </Link>
            )}
            <Link
              href={`/manage?pnr=${booking.pnr}&surname=${booking.surname}`}
              className="text-brand hover:underline"
            >
              Manage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <section className="dash-band rounded-[24px] px-5 py-6 text-ivory sm:px-7">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10 font-display text-xl text-gold">
              {current.name
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div>
              <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-gold">
                <span className="h-px w-5 bg-gold/70" />
                SkyMiles {tierOf(current.points)}
              </p>
              <h1 className="mt-1.5 font-display text-3xl leading-tight sm:text-4xl">
                Welcome, {current.name.split(" ")[0]}.
              </h1>
              <p className="mt-1 text-[12px] text-ivory/55">{current.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-right sm:block">
              <p className="text-[9px] uppercase tracking-[0.16em] text-ivory/45">
                Points
              </p>
              <p className="font-display text-xl text-gold">
                {current.points.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="btn btn-outline-light py-2 text-[12px]"
            >
              Sign out
            </button>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[210px_minmax(0,1fr)]">
        <aside>
          <nav className="hide-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-ink/8 bg-white p-1.5 lg:flex-col">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`shrink-0 rounded-lg px-3 py-2 text-left text-[12.5px] transition ${
                  tab === item.key
                    ? "bg-brand/8 font-semibold text-brand"
                    : "text-ink/60 hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-3 rounded-xl border border-brand/15 bg-gradient-to-br from-[#EAF9FF] to-white p-4">
            <p className="text-[9px] uppercase tracking-[0.2em] text-ink/40">
              SkyMiles
            </p>
            <p className="mt-1 font-display text-2xl text-brand">
              {current.points.toLocaleString()}
            </p>
            <p className="text-[11px] text-ink/50">
              {tierOf(current.points)} member
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand/10">
              <div
                className="chart-bar h-full rounded-full bg-gradient-to-r from-brand to-sky"
                style={{
                  width: `${Math.min(100, Math.max(6, (current.points % 1000) / 10))}%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-[9.5px] text-ink/40">
              {Math.max(0, 1000 - (current.points % 1000))} points to the next
              tier
            </p>
          </div>
        </aside>

        <div>
          {notice && (
            <p className="mb-3 rounded-lg bg-brand/5 px-3 py-2 text-[12px] text-brand">
              {notice}
            </p>
          )}
          {error && (
            <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
              {error}
            </p>
          )}

          {tab === "overview" && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  ["Upcoming trips", String(upcoming.length)],
                  ["Past bookings", String(past.length)],
                  ["Saved passengers", String(current.savedPassengers.length)],
                ].map(([label, value]) => (
                  <div key={label} className="stat-tile rounded-xl p-4">
                    <p className="pl-1 font-display text-2xl text-brand">{value}</p>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40">
                      {label}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Next trip</p>
                {upcoming[0] ? (
                  bookingCard(upcoming[0])
                ) : (
                  <div className="rounded-2xl border border-dashed border-ink/15 bg-white p-6 text-center">
                    <p className="text-sm text-ink/55">No upcoming flight.</p>
                    <Link href="/book" className="btn btn-primary mt-3 py-2 text-[12px]">
                      Find a flight
                    </Link>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Manage booking", "/manage"],
                  ["Online check-in", "/check-in"],
                  ["Flight status", "/status"],
                ].map(([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    className="rounded-xl border border-ink/8 bg-white px-4 py-3 text-[12.5px] font-medium text-ink/70 transition hover:border-brand hover:text-brand"
                  >
                    {label} →
                  </Link>
                ))}
              </div>
            </div>
          )}

          {tab === "bookings" && (
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-sm font-semibold">Upcoming</p>
                <div className="space-y-2">
                  {upcoming.length === 0 && (
                    <p className="rounded-xl border border-dashed border-ink/15 bg-white p-5 text-[12.5px] text-ink/50">
                      No upcoming bookings.
                    </p>
                  )}
                  {upcoming.map(bookingCard)}
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Past and cancelled</p>
                <div className="space-y-2">
                  {past.length === 0 && (
                    <p className="rounded-xl border border-dashed border-ink/15 bg-white p-5 text-[12.5px] text-ink/50">
                      No past bookings yet.
                    </p>
                  )}
                  {past.map(bookingCard)}
                </div>
              </div>
            </div>
          )}

          {tab === "passengers" && (
            <div className="space-y-4">
              <div className="space-y-2">
                {current.savedPassengers.length === 0 && (
                  <p className="rounded-xl border border-dashed border-ink/15 bg-white p-5 text-[12.5px] text-ink/50">
                    No saved passengers. Add one to speed up checkout.
                  </p>
                )}
                {current.savedPassengers.map((passenger) => (
                  <div
                    key={passenger.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-ink/8 bg-white px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {passenger.firstName} {passenger.lastName}
                      </p>
                      <p className="text-[11px] text-ink/45">
                        {passenger.nationality} · born {passenger.dob}
                        {passenger.passport ? ` · ${passenger.passport}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        patch(
                          { action: "remove-passenger", passengerId: passenger.id },
                          "Passenger removed.",
                        )
                      }
                      className="text-[11px] text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  patch({ action: "add-passenger", passenger: pax }, "Passenger saved.");
                  setPax({
                    firstName: "",
                    lastName: "",
                    dob: "",
                    gender: "Female",
                    nationality: "Pakistan",
                    passport: "",
                    passportExpiry: "",
                  });
                }}
                className="rounded-2xl border border-ink/8 bg-white p-4"
              >
                <p className="text-sm font-semibold">Add a passenger</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  <input
                    className="field"
                    placeholder="First name"
                    value={pax.firstName}
                    onChange={(event) =>
                      setPax((current) => ({ ...current, firstName: event.target.value }))
                    }
                    required
                  />
                  <input
                    className="field"
                    placeholder="Last name"
                    value={pax.lastName}
                    onChange={(event) =>
                      setPax((current) => ({ ...current, lastName: event.target.value }))
                    }
                    required
                  />
                  <input
                    className="field"
                    type="date"
                    value={pax.dob}
                    onChange={(event) =>
                      setPax((current) => ({ ...current, dob: event.target.value }))
                    }
                    required
                  />
                  <input
                    className="field"
                    placeholder="Nationality"
                    value={pax.nationality}
                    onChange={(event) =>
                      setPax((current) => ({ ...current, nationality: event.target.value }))
                    }
                  />
                  <input
                    className="field"
                    placeholder="Passport number"
                    value={pax.passport}
                    onChange={(event) =>
                      setPax((current) => ({
                        ...current,
                        passport: event.target.value.toUpperCase(),
                      }))
                    }
                  />
                  <input
                    className="field"
                    type="date"
                    value={pax.passportExpiry}
                    onChange={(event) =>
                      setPax((current) => ({
                        ...current,
                        passportExpiry: event.target.value,
                      }))
                    }
                  />
                </div>
                <button type="submit" className="btn btn-primary mt-3 py-2 text-[12px]">
                  Save passenger
                </button>
              </form>
            </div>
          )}

          {tab === "settings" && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                patch({ name: profile.name, phone: profile.phone }, "Profile saved.");
              }}
              className="rounded-2xl border border-ink/8 bg-white p-5"
            >
              <p className="text-sm font-semibold">Profile</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label>
                  <span className="field-label">Full name</span>
                  <input
                    value={profile.name}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, name: event.target.value }))
                    }
                    className="field"
                  />
                </label>
                <label>
                  <span className="field-label">Phone</span>
                  <input
                    value={profile.phone}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, phone: event.target.value }))
                    }
                    className="field"
                  />
                </label>
                <label>
                  <span className="field-label">Email</span>
                  <input value={current.email} disabled className="field opacity-60" />
                </label>
                <label>
                  <span className="field-label">Member since</span>
                  <input
                    value={new Date(current.createdAt).toISOString().slice(0, 10)}
                    disabled
                    className="field opacity-60"
                  />
                </label>
              </div>
              <button type="submit" className="btn btn-primary mt-3 py-2 text-[12px]">
                Save changes
              </button>
              <p className="mt-4 border-t border-ink/5 pt-3 text-[11px] leading-relaxed text-ink/45">
                Notifications are sent to {current.email} when email delivery is
                configured. Password changes are managed by our support team.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
