"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import SeatMap from "@/components/SeatMap";
import { LAYOUTS, type Seat } from "@/lib/seats";
import type { FareClass } from "@/lib/schedule";
import { money, prettyDate, hoursUntil } from "@/lib/format";

type Booking = {
  pnr: string;
  surname: string;
  email: string;
  status: "confirmed" | "checked-in" | "cancelled";
  cabin: FareClass;
  fareLabel: string;
  seatIds: string[];
  amounts: {
    fare: number;
    taxes: number;
    seats: number;
    extras: number;
    discount: number;
    total: number;
  };
  refundAmount?: number;
  services: Array<{ key: string; label: string; qty: number; price: number }>;
  passengers: Array<{ id: string; firstName: string; lastName: string; meal: string }>;
  flight: {
    id: string;
    code: string;
    airline?: string;
    from: string;
    to: string;
    date: string;
    depart: string;
    arrive: string;
    arriveDayOffset: number;
    terminal: string;
    gate: string;
    aircraft: string;
    layout: "a320neo" | "b7879" | "a350900";
    minutes: number;
  };
};

type SeatWithPrice = Seat & { price?: number; allowed?: boolean };

function cabinFor(cabin: FareClass) {
  if (cabin === "economy") return "Economy" as const;
  if (cabin === "premium") return "Premium economy" as const;
  return "Business" as const;
}

export default function ManageBooking() {
  const search = useSearchParams();
  const [pnr, setPnr] = useState(search.get("pnr") ?? "");
  const [surname, setSurname] = useState(search.get("surname") ?? "");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [seats, setSeats] = useState<SeatWithPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showSeats, setShowSeats] = useState(false);
  const [seatPassenger, setSeatPassenger] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function load(nextPnr = pnr, nextSurname = surname) {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(
        `/api/booking/${encodeURIComponent(nextPnr.trim().toUpperCase())}?surname=${encodeURIComponent(nextSurname.trim())}`,
      );
      const data = await response.json();
      if (!response.ok) {
        setBooking(null);
        setError(data.error ?? "Booking not found.");
        return;
      }
      setBooking(data.booking);
      setSeats(data.seats ?? []);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (search.get("pnr") && search.get("surname")) {
      load(search.get("pnr") ?? "", search.get("surname") ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    if (!booking) return;
    setNotice(null);
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(
        `/api/booking/${encodeURIComponent(booking.pnr)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ surname: booking.surname, action, ...extra }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "That action did not work.");
        return;
      }
      setBooking(data.booking);
      if (action === "change-seat" || action === "add-bag") {
        await load(booking.pnr, booking.surname);
      }
      if (action === "cancel") {
        setNotice(`Booking cancelled. A refund of ${money(data.refund)} will return to the original card.`);
        setConfirmCancel(false);
      } else if (action === "add-bag") {
        setNotice("One extra 23 kg bag added. $45 was added to the booking total.");
      } else if (action === "change-seat") {
        setNotice(`Seat changed to ${extra.seatId}.`);
        setShowSeats(false);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const until = booking
    ? hoursUntil(booking.flight.date, booking.flight.depart)
    : 0;
  const departed = until < 0;
  const canCancel = booking && booking.status !== "cancelled" && until > 2;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-[11px] uppercase tracking-[0.28em] text-brand/70">
        Manage booking
      </p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">
        Find your booking.
      </h1>
      <p className="mt-2 max-w-xl text-sm text-ink/55">
        Enter the six-character reference and the surname of the lead passenger.
        You can change a seat, add a bag or cancel within the fare rules.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          load();
        }}
        className="panel mt-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label>
          <span className="field-label">Booking reference</span>
          <input
            value={pnr}
            onChange={(event) => setPnr(event.target.value.toUpperCase())}
            className="field tracking-[0.12em]"
            placeholder="SKY001"
            maxLength={6}
            required
          />
        </label>
        <label>
          <span className="field-label">Surname</span>
          <input
            value={surname}
            onChange={(event) => setSurname(event.target.value)}
            className="field"
            placeholder="Khan"
            required
          />
        </label>
        <button type="submit" disabled={loading} className="btn btn-primary h-[42px]">
          {loading ? "Finding…" : "Find booking"}
        </button>
      </form>

      <p className="mt-2 text-[11px] text-ink/40">
        Your booking reference is on the confirmation email and your e-ticket.
      </p>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {booking && (
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#071B35] px-5 py-3.5 text-ivory">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-ivory/45">
                    {booking.flight.airline ?? "SkyLine Airways"} · {booking.flight.code}
                  </p>
                  <p className="font-display text-lg">
                    {booking.flight.from} → {booking.flight.to}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                    booking.status === "cancelled"
                      ? "bg-red-400/20 text-red-200"
                      : booking.status === "checked-in"
                        ? "bg-brand/40 text-ivory"
                        : "bg-white/15 text-ivory"
                  }`}
                >
                  {booking.status}
                </span>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                    Date
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {prettyDate(booking.flight.date)}
                  </p>
                  <p className="mt-1 text-[12px] text-ink/55">
                    {booking.flight.depart} – {booking.flight.arrive}
                    {booking.flight.arriveDayOffset ? " +1" : ""} ·{" "}
                    {booking.flight.aircraft}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                    Terminal and gate
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {booking.flight.terminal} · gate {booking.flight.gate}
                  </p>
                  <p className="mt-1 text-[12px] text-ink/55">
                    {departed
                      ? "This flight has departed."
                      : `Departs in ${Math.max(0, Math.round(until))} hours.`}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                    Passengers and seats
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {booking.passengers.map((pax, index) => (
                      <div
                        key={pax.id}
                        className="flex items-center justify-between rounded-lg bg-[#f5f8fd] px-3 py-2 text-[12.5px]"
                      >
                        <span>
                          {pax.firstName} {pax.lastName}
                          <span className="ml-2 text-[11px] text-ink/40">
                            {pax.meal}
                          </span>
                        </span>
                        <span className="font-semibold text-brand">
                          {booking.seatIds[index] ?? "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                    Fare
                  </p>
                  <p className="mt-1 text-sm">{booking.fareLabel}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                    Total paid
                  </p>
                  <p className="mt-1 text-sm font-semibold text-brand">
                    {money(booking.amounts.total)}
                  </p>
                  {booking.status === "cancelled" && (
                    <p className="mt-0.5 text-[11px] text-red-600">
                      Refund {money(booking.refundAmount ?? 0)}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {showSeats && booking.status !== "cancelled" && (
              <section className="rounded-2xl border border-ink/8 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Change a seat</p>
                  <button
                    type="button"
                    onClick={() => setShowSeats(false)}
                    className="text-[12px] text-ink/45 hover:text-brand"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {booking.passengers.map((pax, index) => (
                    <button
                      key={pax.id}
                      type="button"
                      onClick={() => setSeatPassenger(index)}
                      className={`rounded-lg border px-3 py-1.5 text-[11.5px] ${
                        seatPassenger === index
                          ? "border-brand bg-brand/8 font-semibold text-brand"
                          : "border-ink/10 text-ink/60"
                      }`}
                    >
                      {pax.firstName} · {booking.seatIds[index]}
                    </button>
                  ))}
                </div>
                <div className="mt-3">
                  <SeatMap
                    layout={LAYOUTS[booking.flight.layout]}
                    seats={seats}
                    selected={booking.seatIds[seatPassenger] ?? null}
                    loading={loading}
                    lockedCabin={cabinFor(booking.cabin)}
                    disableSeat={(seat) =>
                      Boolean(
                        (seat as SeatWithPrice).allowed === false &&
                          !booking.seatIds.includes(seat.id),
                      )
                    }
                    onSelect={(id) => {
                      if (id === booking.seatIds[seatPassenger]) return;
                      act("change-seat", { seatId: id, passengerIndex: seatPassenger });
                    }}
                  />
                </div>
                <p className="mt-2 text-center text-[11px] text-ink/45">
                  Tap a free seat to move this passenger. A price difference is
                  added to the booking.
                </p>
              </section>
            )}

            {notice && (
              <p className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-3 text-sm text-brand">
                {notice}
              </p>
            )}

            {confirmCancel && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-800">
                  Cancel booking {booking.pnr}?
                </p>
                <p className="mt-1 text-[12px] text-red-700">
                  Fare rules apply: economy pays a $60 fee, premium $35, business
                  and first are fully refundable. The seats go back on sale.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => act("cancel")}
                    disabled={loading}
                    className="btn bg-red-600 px-4 py-2 text-[12px] text-white hover:bg-red-700"
                  >
                    Yes, cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    className="btn btn-ghost py-2 text-[12px]"
                  >
                    Keep booking
                  </button>
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-2 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-ink/8 bg-white p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-ink/40">
                Actions
              </p>
              <div className="mt-3 grid gap-2">
                <a
                  href={`/api/ticket/${booking.pnr}`}
                  className="btn btn-primary py-2.5 text-[12px]"
                  download
                >
                  Download e-ticket PDF
                </a>
                <Link
                  href={`/ticket/${booking.pnr}`}
                  className="btn btn-ghost py-2.5 text-[12px]"
                >
                  Print itinerary
                </Link>
                {booking.status === "confirmed" && !departed && (
                  <Link
                    href={`/check-in?pnr=${booking.pnr}&surname=${booking.surname}`}
                    className="btn btn-ghost py-2.5 text-[12px]"
                  >
                    Check in online
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    if (seats.length === 0) load();
                    setShowSeats(true);
                  }}
                  disabled={booking.status === "cancelled" || booking.status === "checked-in" || loading}
                  className="btn btn-ghost py-2.5 text-[12px]"
                >
                  Change seat
                </button>
                <button
                  type="button"
                  onClick={() => act("add-bag")}
                  disabled={booking.status === "cancelled" || loading}
                  className="btn btn-ghost py-2.5 text-[12px]"
                >
                  Add extra bag · $45
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  disabled={!canCancel || loading}
                  className="rounded-lg border border-red-200 px-3 py-2.5 text-[12px] font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Cancel booking
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-ink/8 bg-[#E8F6FD] p-4 text-[11px] leading-relaxed text-ink/55">
              {booking.status === "checked-in"
                ? "This booking is checked in. Seats are locked and the boarding pass is issued."
                : departed
                  ? "This flight has departed. Seat changes and cancellation are closed."
                  : "Seat changes and cancellation close 2 hours before departure. Baggage can be added up to 3 hours before."}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
