"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { money, type Flight } from "@/lib/flights";
import { LAYOUTS, seatClassLabel, seatNote, type Seat } from "@/lib/seats";
import type { AiAction } from "@/lib/ai";
import AiConcierge from "./AiConcierge";
import SeatMap from "./SeatMap";

const PlaneStage = dynamic(() => import("./PlaneStage"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[340px] w-full place-items-center rounded-[32px] border border-white/70 bg-[#cfe6f2] sm:h-[440px] lg:h-[520px]">
      <span className="rounded-full bg-white/80 px-4 py-1.5 text-xs text-ink/50">
        Preparing the aircraft…
      </span>
    </div>
  ),
});

type FlightInfo = Flight & { seatsLeft: number };
type Phase = "intro" | "sky" | "cabin" | "pass";

type Booking = {
  pnr: string;
  flightCode: string;
  seatId: string;
  name: string;
  email: string;
  total: number;
  gate: string;
};

const STEPS = ["Route", "Cabin", "Pass"];

const PHASE_INDEX: Record<Exclude<Phase, "intro">, number> = {
  sky: 0,
  cabin: 1,
  pass: 2,
};

export default function BookingApp() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [flights, setFlights] = useState<FlightInfo[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [flight, setFlight] = useState<FlightInfo | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [seatId, setSeatId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [status, setStatus] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoadError(false);

    fetch("/api/flights")
      .then((response) => response.json())
      .then((data: { flights: FlightInfo[] }) => {
        if (!alive) return;
        setFlights(data.flights);
        setFlight((current) => current ?? data.flights[0] ?? null);
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });

    return () => {
      alive = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!flight) return;
    let alive = true;
    setLoadingSeats(true);

    fetch(`/api/seats?flightId=${flight.id}`)
      .then((response) => response.json())
      .then((data: { seats: Seat[] }) => {
        if (!alive) return;
        setSeats(data.seats);
      })
      .catch(() => {
        if (alive) setSeats([]);
      })
      .finally(() => {
        if (alive) setLoadingSeats(false);
      });

    return () => {
      alive = false;
    };
  }, [flight, refreshKey]);

  const seat = useMemo(
    () => seats.find((item) => item.id === seatId) ?? null,
    [seats, seatId],
  );

  const layout = flight ? LAYOUTS[flight.layout] : LAYOUTS.a320neo;
  const total = flight ? flight.price + (seat?.extra ?? 0) : 0;
  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const canConfirm = Boolean(seat && name.trim().length > 1 && emailValid);

  function startSky() {
    setPhase("sky");
  }

  function goBack() {
    if (phase === "cabin") setPhase("sky");
    else if (phase === "pass") setPhase("cabin");
    else if (phase === "sky") setPhase("intro");
  }

  function chooseFlight(next: FlightInfo) {
    setFlight(next);
    setSeatId(null);
    setError(null);
    setPhase("sky");
  }

  function reset() {
    setPhase("sky");
    setSeatId(null);
    setBooking(null);
    setError(null);
    setName("");
    setEmail("");
    setRefreshKey((key) => key + 1);
  }

  async function confirmBooking() {
    if (!flight || !seat || !canConfirm) return;

    setStatus("loading");
    setError(null);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flightId: flight.id,
          seatId: seat.id,
          name: name.trim(),
          email: email.trim(),
        }),
      });

      const data = (await response.json()) as {
        booking?: Booking;
        error?: string;
      };

      if (!response.ok || !data.booking) {
        setError(data.error ?? "Booking failed. Please try again.");
        if (response.status === 409) {
          setSeatId(null);
          setRefreshKey((key) => key + 1);
        }
        return;
      }

      setBooking(data.booking);
      setPhase("pass");
      setRefreshKey((key) => key + 1);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setStatus("idle");
    }
  }

  function handleAiAction(action: AiAction) {
    if (action.type === "flight") {
      const next = flights.find((item) => item.id === action.id);
      if (next) {
        setFlight(next);
        setSeatId(null);
        if (phase === "intro") setPhase("sky");
      }
      return;
    }

    const match = seats.find((item) => item.id === action.id && !item.occupied);
    if (match) {
      setSeatId(match.id);
      setPhase("cabin");
    }
  }

  if (phase === "intro") {
    return (
      <main
        className="intro relative flex min-h-screen cursor-pointer flex-col items-center justify-center overflow-hidden px-6 text-center text-ivory"
        onClick={startSky}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") startSky();
        }}
        role="button"
        tabIndex={0}
        aria-label="Enter the SkyLine booking experience"
      >
        <div className="intro-bg" aria-hidden>
          <img
            src="/images/auth-plane.jpg"
            alt=""
            className="intro-bg-img"
            loading="eager"
            decoding="async"
          />
          <div className="intro-overlay" aria-hidden />
        </div>

        <div className="relative z-10 flex max-w-xl flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[10px] uppercase tracking-[0.34em] text-ivory/70 backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
            SkyLine Airways
          </span>

          <h1
            className="mt-7 font-display text-4xl leading-[1.05] text-white drop-shadow-[0_4px_24px_rgba(4,13,27,0.6)] sm:text-6xl"
            style={{ animation: "rise 0.9s cubic-bezier(0.22,1,0.36,1) 0.15s both" }}
          >
            Step into
            <span className="block italic text-sky drop-shadow-[0_4px_24px_rgba(0,212,255,0.35)]">the sky.</span>
          </h1>

          <p
            className="mt-5 max-w-md text-center text-sm leading-relaxed text-ivory/80 sm:text-base"
            style={{ animation: "rise 0.9s cubic-bezier(0.22,1,0.36,1) 0.35s both" }}
          >
            Three routes, three aircraft, and a cabin you can walk through
            before you book. No payment. Just your seat.
          </p>

          <button
            type="button"
            onClick={startSky}
            className="group mt-9 inline-flex items-center gap-3 rounded-2xl bg-sky px-8 py-4 text-sm font-semibold text-ink shadow-[0_20px_50px_-18px_rgba(0,212,255,0.6)] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_24px_60px_-16px_rgba(0,212,255,0.8)] active:scale-95"
            style={{ animation: "pop 0.7s cubic-bezier(0.22,1,0.36,1) 0.6s both" }}
          >
            Click to begin
            <span className="inline-block transition group-hover:translate-x-1">→</span>
          </button>

          <p className="mt-5 text-[11px] uppercase tracking-[0.3em] text-ivory/40">
            Tap anywhere
          </p>
        </div>
      </main>
    );
  }

  const stepIndex = PHASE_INDEX[phase];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-ink/5 bg-ivory/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/10 bg-white text-ink/60 transition hover:border-brand hover:text-brand"
            >
              ←
            </button>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-brand text-ivory">
              ✈
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold tracking-wide">
                SKYLINE AIRWAYS
              </p>
              <p className="truncate text-[10px] uppercase tracking-[0.2em] text-ink/40">
                {flight ? flight.aircraft : "Fleet view"}
              </p>
            </div>
          </div>

          <ol className="hidden items-center gap-2 sm:flex">
            {STEPS.map((label, index) => {
              const done = index < stepIndex;
              const active = index === stepIndex;
              return (
                <li key={label} className="flex items-center gap-2">
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full border text-[10px] font-semibold transition ${
                      done
                        ? "border-brand bg-brand text-white"
                        : active
                          ? "border-brand bg-brand/10 text-brand ring-4 ring-brand/10"
                          : "border-ink/10 bg-white text-ink/35"
                    }`}
                  >
                    {done ? "✓" : index + 1}
                  </span>
                  <span
                    className={`text-[11px] ${
                      active ? "font-semibold text-ink" : "text-ink/45"
                    }`}
                  >
                    {label}
                  </span>
                  {index < STEPS.length - 1 && (
                    <span className="mx-1 h-px w-5 bg-ink/10" />
                  )}
                </li>
              );
            })}
          </ol>

          <div className="hidden text-right text-[11px] text-ink/50 md:block">
            {flight ? (
              <>
                <p className="font-semibold text-ink/80">
                  {flight.from.code} → {flight.to.code}
                </p>
                <p>{flight.weather}</p>
              </>
            ) : (
              <p>3 live routes</p>
            )}
          </div>
        </div>
      </header>

      {loadError && (
        <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
          <div className="rounded-2xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-ink/70">
            The booking server did not answer.{" "}
            <button
              type="button"
              className="font-semibold text-brand underline"
              onClick={() => setRefreshKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6">
        {phase === "sky" && flight && (
          <section className="rise">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em] text-brand/70">
                  Live aircraft · 360°
                </p>
                <h1 className="mt-1.5 font-display text-3xl leading-tight sm:text-4xl">
                  Tap the aircraft to step inside.
                </h1>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-ink/50">
                Drag to look around the sky. Click the aircraft, and the cabin
                opens with live seat numbers.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_336px]">
              <PlaneStage
                key={flight.layout}
                layout={flight.layout}
                aircraft={flight.aircraft}
                weather={flight.weather}
                onEnter={() => setPhase("cabin")}
              />

              <aside className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-ink/40">
                    Choose a route
                  </p>
                  <span className="text-[11px] text-ink/40">Live seats</span>
                </div>

                {flights.map((item) => {
                  const active = item.id === flight.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => chooseFlight(item)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-brand bg-white shadow-lg shadow-brand/10 ring-1 ring-brand/20"
                          : "border-ink/8 bg-white/70 hover:border-brand/40 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-ink/50">
                          {item.code}
                        </span>
                        {item.tag && (
                          <span className="rounded-full bg-brand/8 px-2 py-0.5 text-[10px] font-medium text-brand">
                            {item.tag}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">
                            {item.from.code} → {item.to.code}
                          </p>
                          <p className="text-[11px] text-ink/50">
                            {item.from.city} to {item.to.city}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-brand">
                          {money(item.price)}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px] text-ink/45">
                        <span>
                          {item.depart} – {item.arrive} · {item.duration}
                        </span>
                        <span>{item.seatsLeft} free</span>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setPhase("cabin")}
                  className="group flex w-full items-center justify-between rounded-2xl bg-ink px-5 py-4 text-sm font-semibold text-ivory shadow-lg shadow-ink/20 transition hover:bg-brand"
                >
                  Open the cabin
                  <span className="transition group-hover:translate-x-1">→</span>
                </button>

                <div className="rounded-2xl border border-ink/8 bg-white/60 p-4 text-[11px] leading-relaxed text-ink/55">
                  {flight.from.note} → {flight.to.note}. Gate {flight.gate},
                  terminal {flight.terminal}. Weather at departure:{" "}
                  {flight.weather}.
                </div>
              </aside>
            </div>
          </section>
        )}

        {phase === "cabin" && flight && (
          <section className="sheet-up grid gap-5 lg:grid-cols-[minmax(0,1fr)_356px]">
            <div>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.3em] text-brand/70">
                    Inside {flight.aircraft}
                  </p>
                  <h1 className="mt-1.5 font-display text-3xl leading-tight sm:text-4xl">
                    Pick a real seat.
                  </h1>
                </div>
                <p className="text-xs text-ink/50">
                  {flight.code} · {flight.from.code} → {flight.to.code}
                </p>
              </div>

              <SeatMap
                layout={layout}
                seats={seats}
                selected={seatId}
                loading={loadingSeats}
                onSelect={(id) => {
                  setSeatId(id);
                  setError(null);
                }}
              />
            </div>

            <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
              <div className="rounded-3xl border border-ink/8 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-ink/40">
                    Your seat
                  </p>
                  {seat && (
                    <span className="rounded-full bg-brand/8 px-2 py-0.5 text-[10px] font-medium text-brand">
                      {seat.position}
                    </span>
                  )}
                </div>

                {seat ? (
                  <div key={seat.id} className="pop mt-2">
                    <p className="font-display text-4xl leading-none text-brand">
                      {seat.id}
                    </p>
                    <p className="mt-2 text-sm text-ink/70">
                      {seatClassLabel(seat)}
                    </p>
                    <p className="text-[11px] text-ink/45">{seatNote(seat)}</p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-ink/50">
                    Tap a free seat in the cabin map.
                  </p>
                )}

                <div className="mt-4 space-y-2 border-t border-ink/5 pt-4 text-sm">
                  <div className="flex justify-between text-ink/60">
                    <span>Base fare</span>
                    <span>{money(flight.price)}</span>
                  </div>
                  <div className="flex justify-between text-ink/60">
                    <span>Seat</span>
                    <span>{money(seat?.extra ?? 0)}</span>
                  </div>
                  <div className="flex items-baseline justify-between pt-1 text-base font-semibold">
                    <span>Total</span>
                    <span className="text-brand">{money(total)}</span>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Passenger full name"
                    className="w-full rounded-xl border border-ink/10 bg-[#f5f8fd] px-3.5 py-2.5 text-sm outline-none transition focus:border-brand focus:bg-white"
                  />
                  <input
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Email address"
                    type="email"
                    className="w-full rounded-xl border border-ink/10 bg-[#f5f8fd] px-3.5 py-2.5 text-sm outline-none transition focus:border-brand focus:bg-white"
                  />
                </div>

                {error && (
                  <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[12px] text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!canConfirm || status === "loading"}
                  onClick={confirmBooking}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition enabled:hover:-translate-y-0.5 enabled:hover:bg-[#0f3e7f] disabled:cursor-not-allowed disabled:bg-ink/15 disabled:shadow-none"
                >
                  {status === "loading" ? "Booking…" : "Confirm booking"}
                </button>

                <button
                  type="button"
                  onClick={() => setPhase("sky")}
                  className="mt-2 w-full rounded-xl px-4 py-2 text-[12px] text-ink/45 transition hover:text-ink"
                >
                  Back to the aircraft
                </button>
              </div>

              <div className="rounded-2xl border border-ink/8 bg-white/60 p-4 text-[11px] leading-relaxed text-ink/55">
                Live seat data comes from the booking server. A seat that is
                taken now shows as taken for every guest.
              </div>
            </aside>
          </section>
        )}

        {phase === "pass" && flight && booking && (
          <section className="ticket-in mx-auto max-w-2xl">
            <div className="text-center">
              <span className="inline-grid h-12 w-12 place-items-center rounded-full bg-brand/10 text-xl text-brand">
                ✓
              </span>
              <h1 className="mt-3 font-display text-3xl">You are booked.</h1>
              <p className="mt-1 text-sm text-ink/55">
                A copy is sent to {booking.email}. PNR {booking.pnr}.
              </p>
            </div>

            <div className="relative mt-7 overflow-hidden rounded-[26px] border border-ink/10 bg-white shadow-[0_30px_70px_-40px_rgba(10,27,51,0.6)]">
              <div className="flex items-center justify-between bg-ink px-6 py-4 text-ivory">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.28em] text-ivory/50">
                    Boarding pass
                  </p>
                  <p className="text-sm font-semibold">SkyLine Airways</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-ivory/50">
                    Flight
                  </p>
                  <p className="text-sm font-semibold">{booking.flightCode}</p>
                </div>
              </div>

              <div className="grid gap-6 p-6 sm:grid-cols-[1fr_190px]">
                <div>
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-display text-3xl leading-none">
                        {flight.from.code}
                      </p>
                      <p className="mt-1 text-[11px] text-ink/45">
                        {flight.from.city}
                      </p>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                        <span className="h-px flex-1 bg-ink/15" />
                        <span className="text-[11px] text-brand">✈</span>
                        <span className="h-px flex-1 bg-ink/15" />
                        <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                      </div>
                      <p className="mt-1 text-center text-[10px] text-ink/40">
                        {flight.duration}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-3xl leading-none">
                        {flight.to.code}
                      </p>
                      <p className="mt-1 text-[11px] text-ink/45">
                        {flight.to.city}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                    {[
                      ["Passenger", booking.name],
                      ["Departs", flight.depart],
                      ["Gate", booking.gate],
                      ["Seat", booking.seatId],
                      ["Terminal", flight.terminal],
                      ["Class", seat ? seatClassLabel(seat) : "Economy"],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                          {label}
                        </dt>
                        <dd className="mt-0.5 font-medium">{value}</dd>
                      </div>
                    ))}
                  </dl>

                  <p className="mt-5 text-[11px] text-ink/45">
                    Total paid {money(booking.total)} · confirmed booking
                    taken.
                  </p>
                </div>

                <div className="relative flex flex-col items-center justify-center border-t border-dashed border-ink/15 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                  <span className="absolute -left-[9px] -top-[9px] hidden h-4 w-4 rounded-full bg-ivory sm:block" />
                  <p className="text-[10px] uppercase tracking-[0.24em] text-ink/35">
                    Seat
                  </p>
                  <p className="font-display text-5xl leading-none">
                    {booking.seatId}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-brand">
                    {booking.pnr}
                  </p>
                  <div className="barcode mt-4 h-12 w-32" />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 rounded-xl border border-ink/12 bg-white px-4 py-3 text-sm font-medium text-ink/70 transition hover:border-brand hover:text-brand"
              >
                Print pass
              </button>
              <button
                type="button"
                onClick={() => setPhase("cabin")}
                className="flex-1 rounded-xl border border-ink/12 bg-white px-4 py-3 text-sm font-medium text-ink/70 transition hover:border-brand hover:text-brand"
              >
                Back to cabin
              </button>
              <button
                type="button"
                onClick={reset}
                className="flex-1 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:-translate-y-0.5"
              >
                Book another flight
              </button>
            </div>
          </section>
        )}

        {!flight && !loadError && (
          <div className="grid h-72 place-items-center">
            <span className="rounded-full border border-ink/10 bg-white px-4 py-2 text-sm text-ink/50">
              Loading routes…
            </span>
          </div>
        )}
      </main>

      <footer className="border-t border-ink/5 py-6 text-center text-[11px] text-ink/40">
        SkyLine Airways · Live seat availability from the booking server ·
        No payment is taken
        <span className="mx-2 text-ink/20">|</span>
        <a
          href="https://github.com/amvlab/aircraft-models"
          target="_blank"
          rel="noreferrer"
          className="underline decoration-ink/20 underline-offset-2 hover:text-brand"
        >
          3D aircraft models by amvlab (CC BY 4.0)
        </a>
      </footer>

      {phase !== "pass" && (
        <AiConcierge flightId={flight?.id ?? null} onAction={handleAiAction} />
      )}
    </div>
  );
}
