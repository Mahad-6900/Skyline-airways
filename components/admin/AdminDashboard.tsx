"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { money, prettyDate } from "@/lib/format";

type Stats = {
  bookings: number;
  revenue: number;
  refunded: number;
  passengers: number;
  checkedIn: number;
  cancelled: number;
  promos: number;
  support: number;
  users: number;
};

type AdminBooking = {
  pnr: string;
  surname: string;
  email: string;
  status: string;
  cabin: string;
  fareLabel: string;
  createdAt: string;
  seatIds: string[];
  flight: { code: string; from: string; to: string; date: string };
  passengers: Array<{ firstName: string; lastName: string }>;
  amounts: { total: number };
};

type Promo = {
  code: string;
  label: string;
  type: string;
  value: number;
  minSpend: number;
  active: boolean;
  note: string;
};

type Support = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: string;
  createdAt: string;
};

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  points: number;
  createdAt: string;
  savedPassengers: number;
};

type Data = {
  stats: Stats;
  bookings: AdminBooking[];
  promos: Promo[];
  support: Support[];
  users: AdminUser[];
};

const TABS = ["Overview", "Bookings", "Promotions", "Support", "Users"];

export default function AdminDashboard() {
  const [tab, setTab] = useState("Overview");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [promo, setPromo] = useState({
    code: "",
    label: "",
    type: "percent",
    value: 10,
    minSpend: 0,
    note: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin");
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not load the admin data.");
        return;
      }
      setData(payload);
      setError(null);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cabinCounts = data
    ? (["economy", "premium", "business", "first"] as const).map((key) => ({
        key,
        count: data.bookings.filter((booking) => booking.cabin === key).length,
      }))
    : [];
  const cabinPeak = Math.max(1, ...cabinCounts.map((item) => item.count));

  async function act(body: Record<string, unknown>, success: string) {
    setNotice(null);
    setError(null);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Action failed.");
        return;
      }
      setNotice(success);
      await load();
    } catch {
      setError("Network error. Please try again.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6">
      <section className="dash-band rounded-[24px] px-5 py-6 text-ivory sm:px-7 sm:py-7">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-gold">
              <span className="h-px w-6 bg-gold/70" />
              Admin desk
            </p>
            <h1 className="mt-2 font-display text-3xl">
              Operations overview.
            </h1>
            <p className="mt-1 text-[12px] text-ivory/55">
              Live figures from the booking server. All actions are role
              checked.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={load}
              className="btn btn-outline-light py-2 text-[12px]"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={logout}
              className="btn btn-gold py-2 text-[12px]"
            >
              Sign out
            </button>
          </div>
        </div>
      </section>

      <div className="hide-scrollbar mt-5 flex gap-1 overflow-x-auto rounded-xl border border-ink/8 bg-white p-1.5">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`shrink-0 rounded-lg px-3.5 py-2 text-[12.5px] transition ${
              tab === item
                ? "bg-brand/8 font-semibold text-brand"
                : "text-ink/55 hover:text-ink"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {notice && (
        <p className="mt-3 rounded-lg bg-brand/5 px-3 py-2 text-[12px] text-brand">
          {notice}
        </p>
      )}
      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
          {error}
        </p>
      )}
      {loading && !data && (
        <p className="mt-8 text-center text-sm text-ink/45">Loading the desk…</p>
      )}

      {data && tab === "Overview" && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Confirmed bookings", String(data.stats.bookings)],
              ["Revenue", money(data.stats.revenue)],
              ["Refunded", money(data.stats.refunded)],
              ["Passengers", String(data.stats.passengers)],
              ["Checked in", String(data.stats.checkedIn)],
              ["Cancelled", String(data.stats.cancelled)],
              ["Active promos", String(data.stats.promos)],
              ["Open support", String(data.stats.support)],
            ].map(([label, value]) => (
              <div key={label} className="stat-tile rounded-xl p-4">
                <p className="pl-1 text-[9.5px] uppercase tracking-[0.14em] text-ink/40">
                  {label}
                </p>
                <p className="mt-1 pl-1 font-display text-2xl text-brand">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
            <div className="rounded-2xl border border-ink/8 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Bookings by cabin</p>
                <span className="text-[10px] uppercase tracking-[0.14em] text-ink/35">
                  All time
                </span>
              </div>
              <div className="mt-4 flex h-36 items-end gap-4">
                {cabinCounts.map((item, index) => (
                  <div
                    key={item.key}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <span className="text-[11px] font-semibold text-ink/60">
                      {item.count}
                    </span>
                    <div
                      className="chart-bar w-full rounded-t-md bg-gradient-to-t from-[#0B2D50] to-[#08BDF2]"
                      style={{
                        height: `${Math.max(6, (item.count / cabinPeak) * 100)}%`,
                        animationDelay: `${index * 0.08}s`,
                      }}
                    />
                    <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink/40">
                      {item.key}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ink/8 bg-white p-5">
              <p className="text-sm font-semibold">Today at a glance</p>
              <div className="mt-3 space-y-3 text-[12px]">
                {[
                  ["Passengers booked", String(data.stats.passengers)],
                  ["Checked in", String(data.stats.checkedIn)],
                  ["Open support", String(data.stats.support)],
                  ["Active promotions", String(data.stats.promos)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between border-b border-ink/5 pb-2 last:border-0"
                  >
                    <span className="text-ink/55">{label}</span>
                    <span className="font-semibold text-ink">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-ink/8 bg-white">
            <p className="border-b border-ink/5 px-4 py-3 text-sm font-semibold">
              Latest bookings
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[12px]">
                <thead className="bg-[#f5f8fd] text-[9px] uppercase tracking-[0.12em] text-ink/40">
                  <tr>
                    <th className="px-4 py-2 font-medium">PNR</th>
                    <th className="px-4 py-2 font-medium">Route</th>
                    <th className="px-4 py-2 font-medium">Date</th>
                    <th className="px-4 py-2 font-medium">Cabin</th>
                    <th className="px-4 py-2 font-medium">Total</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bookings.slice(0, 8).map((booking) => (
                    <tr key={booking.pnr} className="border-t border-ink/5">
                      <td className="px-4 py-2 font-mono">{booking.pnr}</td>
                      <td className="px-4 py-2">
                        {booking.flight.code} {booking.flight.from}→{booking.flight.to}
                      </td>
                      <td className="px-4 py-2 text-ink/55">
                        {prettyDate(booking.flight.date)}
                      </td>
                      <td className="px-4 py-2">{booking.fareLabel}</td>
                      <td className="px-4 py-2">{money(booking.amounts.total)}</td>
                      <td className="px-4 py-2">{booking.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {data && tab === "Bookings" && (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-ink/8 bg-white">
          <table className="w-full min-w-[860px] text-left text-[12px]">
            <thead className="bg-[#f5f8fd] text-[9px] uppercase tracking-[0.12em] text-ink/40">
              <tr>
                <th className="px-4 py-2 font-medium">PNR</th>
                <th className="px-4 py-2 font-medium">Passenger</th>
                <th className="px-4 py-2 font-medium">Flight</th>
                <th className="px-4 py-2 font-medium">Seats</th>
                <th className="px-4 py-2 font-medium">Total</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.bookings.map((booking) => (
                <tr key={booking.pnr} className="border-t border-ink/5">
                  <td className="px-4 py-2 font-mono">{booking.pnr}</td>
                  <td className="px-4 py-2">
                    {booking.passengers[0]?.firstName} {booking.passengers[0]?.lastName}
                    <span className="block text-[10px] text-ink/40">{booking.email}</span>
                  </td>
                  <td className="px-4 py-2 text-ink/60">
                    {booking.flight.code} · {prettyDate(booking.flight.date)}
                  </td>
                  <td className="px-4 py-2">{booking.seatIds.join(", ")}</td>
                  <td className="px-4 py-2">{money(booking.amounts.total)}</td>
                  <td className="px-4 py-2">{booking.status}</td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <Link
                        href={`/confirmation/${booking.pnr}`}
                        className="text-brand hover:underline"
                      >
                        View
                      </Link>
                      {booking.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              { action: "cancel-booking", pnr: booking.pnr },
                              `Booking ${booking.pnr} cancelled with a full refund.`,
                            )
                          }
                          className="text-red-600 hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && tab === "Promotions" && (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-ink/8 bg-white">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[#f5f8fd] text-[9px] uppercase tracking-[0.12em] text-ink/40">
                <tr>
                  <th className="px-4 py-2 font-medium">Code</th>
                  <th className="px-4 py-2 font-medium">Offer</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.promos.map((item) => (
                  <tr key={item.code} className="border-t border-ink/5">
                    <td className="px-4 py-2 font-mono">{item.code}</td>
                    <td className="px-4 py-2">
                      {item.label}
                      <span className="block text-[10px] text-ink/40">
                        min spend {money(item.minSpend)}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] ${
                          item.active
                            ? "bg-brand/8 text-brand"
                            : "bg-ink/5 text-ink/45"
                        }`}
                      >
                        {item.active ? "active" : "paused"}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              { action: "toggle-promo", code: item.code },
                              `${item.code} ${item.active ? "paused" : "activated"}.`,
                            )
                          }
                          className="text-brand hover:underline"
                        >
                          {item.active ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              { action: "delete-promo", code: item.code },
                              `${item.code} deleted.`,
                            )
                          }
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              act({ action: "create-promo", ...promo }, `Promo ${promo.code} created.`);
              setPromo({
                code: "",
                label: "",
                type: "percent",
                value: 10,
                minSpend: 0,
                note: "",
              });
            }}
            className="rounded-2xl border border-ink/8 bg-white p-4"
          >
            <p className="text-sm font-semibold">Create a promo</p>
            <div className="mt-3 space-y-2.5">
              <input
                className="field"
                placeholder="Code, e.g. WINTER15"
                value={promo.code}
                onChange={(event) =>
                  setPromo((current) => ({
                    ...current,
                    code: event.target.value.toUpperCase(),
                  }))
                }
                required
                maxLength={14}
              />
              <input
                className="field"
                placeholder="Label, e.g. 15% off winter fares"
                value={promo.label}
                onChange={(event) =>
                  setPromo((current) => ({ ...current, label: event.target.value }))
                }
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="field"
                  value={promo.type}
                  onChange={(event) =>
                    setPromo((current) => ({ ...current, type: event.target.value }))
                  }
                >
                  <option value="percent">Percent off</option>
                  <option value="amount">Amount off</option>
                </select>
                <input
                  className="field"
                  type="number"
                  min={1}
                  value={promo.value}
                  onChange={(event) =>
                    setPromo((current) => ({
                      ...current,
                      value: Number(event.target.value),
                    }))
                  }
                />
              </div>
              <input
                className="field"
                type="number"
                min={0}
                placeholder="Minimum spend"
                value={promo.minSpend}
                onChange={(event) =>
                  setPromo((current) => ({
                    ...current,
                    minSpend: Number(event.target.value),
                  }))
                }
              />
              <textarea
                className="field min-h-[70px]"
                placeholder="Short note shown on the offers page"
                value={promo.note}
                onChange={(event) =>
                  setPromo((current) => ({ ...current, note: event.target.value }))
                }
              />
              <button type="submit" className="btn btn-primary w-full py-2.5 text-[12px]">
                Create promotion
              </button>
            </div>
          </form>
        </div>
      )}

      {data && tab === "Support" && (
        <div className="mt-4 space-y-2">
          {data.support.length === 0 && (
            <p className="rounded-xl border border-dashed border-ink/15 bg-white p-5 text-[12.5px] text-ink/50">
              No support requests yet. Send one from the help page to test it.
            </p>
          )}
          {data.support.map((request) => (
            <div
              key={request.id}
              className="rounded-xl border border-ink/8 bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {request.id} · {request.topic}
                </p>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] ${
                    request.status === "open"
                      ? "bg-gold/15 text-[#7f5f22]"
                      : "bg-brand/8 text-brand"
                  }`}
                >
                  {request.status}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-ink/45">
                {request.name} · {request.email} ·{" "}
                {request.createdAt.slice(0, 10)}
              </p>
              <p className="mt-2 text-[12px] text-ink/60">{request.message}</p>
              <button
                type="button"
                onClick={() =>
                  act(
                    { action: "close-support", id: request.id },
                    `Request ${request.id} updated.`,
                  )
                }
                className="mt-2 text-[11.5px] font-medium text-brand hover:underline"
              >
                {request.status === "open" ? "Mark as closed" : "Reopen"}
              </button>
            </div>
          ))}
        </div>
      )}

      {data && tab === "Users" && (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-ink/8 bg-white">
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead className="bg-[#f5f8fd] text-[9px] uppercase tracking-[0.12em] text-ink/40">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Role</th>
                <th className="px-4 py-2 font-medium">Points</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((user) => (
                <tr key={user.id} className="border-t border-ink/5">
                  <td className="px-4 py-2">{user.name}</td>
                  <td className="px-4 py-2 text-ink/55">{user.email}</td>
                  <td className="px-4 py-2">{user.role}</td>
                  <td className="px-4 py-2">{user.points}</td>
                  <td className="px-4 py-2">
                    <button
                      type="button"
                      onClick={() =>
                        act(
                          { action: "set-role", id: user.id },
                          `${user.name} is now ${user.role === "admin" ? "a customer" : "an admin"}.`,
                        )
                      }
                      className="text-brand hover:underline"
                    >
                      {user.role === "admin" ? "Make customer" : "Make admin"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
