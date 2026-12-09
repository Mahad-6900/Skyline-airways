"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { hoursUntil, money, prettyDate } from "@/lib/format";
import { SkyLineMark } from "@/components/site/Logo";

type Pass = {
  passenger: string;
  seat: string;
  group: string;
  boardingTime: string;
  gate: string;
  qr: string;
};

type Booking = {
  pnr: string;
  surname: string;
  status: "confirmed" | "checked-in" | "cancelled";
  email: string;
  cabin: string;
  fareLabel: string;
  seatIds: string[];
  checkedInAt?: string;
  boardingPasses?: Pass[];
  flight: {
    code: string;
    airline?: string;
    from: string;
    to: string;
    date: string;
    depart: string;
    arrive: string;
    terminal: string;
    gate: string;
    aircraft: string;
    minutes: number;
  };
  passengers: Array<{ id: string; firstName: string; lastName: string }>;
  amounts: { total: number };
};

export default function CheckInFlow() {
  const search = useSearchParams();
  const [pnr, setPnr] = useState(search.get("pnr") ?? "");
  const [surname, setSurname] = useState(search.get("surname") ?? "");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function lookup(nextPnr = pnr, nextSurname = surname) {
    setLoading(true);
    setError(null);
    fetch(
      `/api/booking/${encodeURIComponent(nextPnr.trim().toUpperCase())}?surname=${encodeURIComponent(nextSurname.trim())}`,
    )
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          setBooking(null);
          setError(data.error ?? "Booking not found.");
          return;
        }
        setBooking(data.booking);
      })
      .catch(() => setError("Network error. Please try again."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (search.get("pnr") && search.get("surname")) {
      lookup(search.get("pnr") ?? "", search.get("surname") ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function checkIn() {
    if (!booking) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pnr: booking.pnr, surname: booking.surname }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Check-in did not work.");
        return;
      }
      setBooking(data.booking);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const until = booking
    ? hoursUntil(booking.flight.date, booking.flight.depart)
    : 0;
  const open = until <= 48 && until >= 0.75;
  const passes = booking?.boardingPasses ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6">
      <p className="no-print text-[11px] uppercase tracking-[0.28em] text-brand/70">
        Online check-in
      </p>
      <h1 className="no-print mt-2 font-display text-3xl sm:text-4xl">
        Check in and get your boarding pass.
      </h1>
      <p className="no-print mt-2 max-w-xl text-sm text-ink/55">
        Check-in opens 48 hours before departure and closes 45 minutes before.
        Your seat is already confirmed.
      </p>

      <form
        className="no-print panel mt-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          lookup();
        }}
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
      <p className="no-print mt-2 text-[11px] text-ink/40">
        Find the booking reference and surname on your confirmation email.
      </p>

      {error && (
        <p className="no-print mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {booking && (
        <div className="mt-6 space-y-4">
          <section className="no-print rounded-2xl border border-ink/8 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-ink/40">
                  {booking.flight.code} · {booking.flight.from} → {booking.flight.to}
                </p>
                <p className="mt-1 font-display text-2xl">
                  {prettyDate(booking.flight.date)} · {booking.flight.depart}
                </p>
                <p className="mt-1 text-[12.5px] text-ink/55">
                  {booking.passengers.length} passenger
                  {booking.passengers.length > 1 ? "s" : ""} · {booking.fareLabel} ·
                  seats {booking.seatIds.join(", ")}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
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

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {booking.status === "cancelled" && (
                <p className="text-[12px] text-red-600">
                  This booking is cancelled. Check-in is not possible.
                </p>
              )}
              {booking.status === "confirmed" && !open && (
                <p className="rounded-lg bg-[#E8F6FD] px-3 py-2 text-[12px] text-ink/60">
                  {until > 48
                    ? "Check-in opens 48 hours before departure."
                    : "Check-in is closed 45 minutes before departure."}
                </p>
              )}
              {booking.status === "confirmed" && open && (
                <>
                  <button
                    type="button"
                    onClick={checkIn}
                    disabled={loading}
                    className="btn btn-primary"
                  >
                    {loading ? (
                      <>
                        <span className="spinner" />
                        Checking in…
                      </>
                    ) : (
                      "Check in now"
                    )}
                  </button>
                  <span className="text-[11px] text-ink/45">
                    This confirms all passengers on the booking.
                  </span>
                </>
              )}
            </div>
          </section>

          {passes.length > 0 && (
            <>
              <div className="no-print flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  Boarding pass{passes.length > 1 ? "es" : ""} ready
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn btn-ghost py-2 text-[12px]"
                  >
                    Print / Save as PDF
                  </button>
                  <Link
                    href={`/manage?pnr=${booking.pnr}&surname=${booking.surname}`}
                    className="btn btn-primary py-2 text-[12px]"
                  >
                    Manage booking
                  </Link>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {passes.map((pass) => (
                  <article
                    key={`${pass.passenger}-${pass.seat}`}
                    className="print-sheet overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm"
                  >
                    <div className="flex items-center justify-between bg-[#071B35] px-4 py-3 text-ivory">
                      <div className="flex items-center gap-2.5">
                        <SkyLineMark light size={30} />
                        <div>
                          <p className="font-display text-base tracking-[0.06em]">
                            SKYLINE
                          </p>
                          <p className="text-[9px] uppercase tracking-[0.24em] text-ivory/45">
                            Airways · boarding pass
                          </p>
                        </div>
                      </div>
                      <p className="font-mono text-sm tracking-[0.14em]">{booking.pnr}</p>
                    </div>

                    <div className="p-4">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                        Passenger
                      </p>
                      <p className="text-lg font-semibold">{pass.passenger}</p>

                      <div className="mt-3 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                            From
                          </p>
                          <p className="font-display text-3xl leading-none">
                            {booking.flight.from}
                          </p>
                        </div>
                        <span className="pb-1 text-brand">✈</span>
                        <div className="text-right">
                          <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                            To
                          </p>
                          <p className="font-display text-3xl leading-none">
                            {booking.flight.to}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                        {[
                          ["Flight", booking.flight.code],
                          ["Seat", pass.seat],
                          ["Group", pass.group],
                          ["Gate", pass.gate],
                        ].map(([label, value]) => (
                          <div key={label} className="rounded-lg bg-[#f5f8fd] px-1 py-1.5">
                            <p className="text-[8px] uppercase tracking-[0.1em] text-ink/35">
                              {label}
                            </p>
                            <p className="mt-0.5 text-[12px] font-semibold">{value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3 border-t border-dashed border-ink/15 pt-3">
                        <div className="text-[10.5px] leading-relaxed text-ink/55">
                          <p>
                            {prettyDate(booking.flight.date)} · boards{" "}
                            {pass.boardingTime}
                          </p>
                          <p>Terminal {booking.flight.terminal}</p>
                          <p className="mt-1 text-[9px] uppercase tracking-[0.1em] text-ink/35">
                            Gate closes 20 min before departure
                          </p>
                        </div>
                        <div
                          className="qr h-[86px] w-[86px] shrink-0"
                          aria-label="Boarding pass QR code"
                          dangerouslySetInnerHTML={{ __html: pass.qr }}
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <p className="no-print text-[11px] text-ink/40">
                Show the QR code at the gate. Arrive at least 60 minutes before
                departure. Total paid {money(booking.amounts.total)}.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
