"use client";

import { useEffect, useState } from "react";
import { clamp, prettyDate, todayIso } from "@/lib/format";

type State = {
  status: string;
  delayMinutes: number;
  estimated: string;
  label: string;
};

type Flight = {
  id: string;
  code: string;
  airline: string;
  from: string;
  to: string;
  via?: string;
  date: string;
  depart: string;
  arrive: string;
  arriveDayOffset: number;
  minutes: number;
  aircraft: string;
  terminal: string;
  gate: string;
  stops: number;
};

type Detail = {
  flight: Flight;
  state: State;
  estimatedArrival: string;
};

function statusTone(status: string): string {
  if (status === "Cancelled") return "bg-red-50 text-red-600 border-red-200";
  if (status === "Delayed") return "bg-gold/15 text-[#7f5f22] border-gold/30";
  if (status === "In the air") return "bg-brand/10 text-brand border-brand/20";
  return "bg-brand/10 text-brand border-brand/20";
}

function progressOf(flight: Flight): number {
  const start = new Date(`${flight.date}T${flight.depart}:00Z`).getTime();
  const end = start + flight.minutes * 60_000;
  return clamp((Date.now() - start) / (end - start), 0, 1);
}

export default function FlightStatus() {
  const [date, setDate] = useState(todayIso());
  const [flightNo, setFlightNo] = useState("");
  const [board, setBoard] = useState<Array<Flight & { state: State }>>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadBoard(nextDate = date) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/status?date=${nextDate}`);
      const data = await response.json();
      setBoard(data.flights ?? []);
    } catch {
      setError("Could not load the departures board.");
    } finally {
      setLoading(false);
    }
  }

  async function search(nextFlight = flightNo, nextDate = date) {
    if (!nextFlight.trim()) {
      setDetail(null);
      loadBoard(nextDate);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/status?flightNo=${encodeURIComponent(nextFlight)}&date=${nextDate}`,
      );
      const data = await response.json();
      if (!response.ok) {
        setDetail(null);
        setError(data.error ?? "Flight not found.");
        return;
      }
      setDetail(data);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBoard(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const progress = detail ? progressOf(detail.flight) : 0;
  const planeX = 40 + 520 * progress;
  const planeY =
    Math.pow(1 - progress, 2) * 130 +
    2 * (1 - progress) * progress * 24 +
    Math.pow(progress, 2) * 130;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-[11px] uppercase tracking-[0.28em] text-brand/70">
        Flight status
      </p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">
        Track a SkyLine flight.
      </h1>
      <p className="mt-2 max-w-xl text-sm text-ink/55">
        Gate, terminal, delay and arrival for any flight number. Times come from
        the published schedule, not live radar.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
        className="panel mt-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label>
          <span className="field-label">Flight number</span>
          <input
            value={flightNo}
            onChange={(event) => setFlightNo(event.target.value.toUpperCase())}
            className="field tracking-[0.1em]"
            placeholder="SL 201"
          />
        </label>
        <label>
          <span className="field-label">Date</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="field"
          />
        </label>
        <button type="submit" disabled={loading} className="btn btn-primary h-[42px]">
          {loading ? "Checking…" : "Check status"}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {detail && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-ink/10 bg-white">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/5 px-5 py-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-ink/40">
                {detail.flight.airline} · {detail.flight.aircraft}
              </p>
              <h2 className="mt-1 font-display text-2xl">
                {detail.flight.code} · {detail.flight.from} → {detail.flight.to}
              </h2>
              <p className="mt-1 text-[12px] text-ink/50">
                {prettyDate(detail.flight.date)} · terminal{" "}
                {detail.flight.terminal} · gate {detail.flight.gate}
              </p>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${statusTone(
                detail.state.status,
              )}`}
            >
              {detail.state.status}
            </span>
          </div>

          <div className="grid gap-6 p-5 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                    Scheduled
                  </p>
                  <p className="font-display text-3xl leading-none">
                    {detail.flight.depart}
                  </p>
                  <p className="mt-1 text-[11px] text-ink/45">
                    {detail.flight.from}
                  </p>
                </div>
                <div className="flex-1">
                  <p className="text-center text-[10px] text-ink/40">
                    {Math.floor(detail.flight.minutes / 60)}h{" "}
                    {detail.flight.minutes % 60
                      ? `${detail.flight.minutes % 60}m`
                      : ""}
                  </p>
                  <div className="mt-1 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                    <span className="route-line h-px flex-1" />
                    <span className="text-[10px] text-brand">✈</span>
                    <span className="route-line h-px flex-1" />
                    <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                    Scheduled
                  </p>
                  <p className="font-display text-3xl leading-none">
                    {detail.flight.arrive}
                  </p>
                  <p className="mt-1 text-[11px] text-ink/45">{detail.flight.to}</p>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 text-[12px]">
                <div className="rounded-lg bg-[#f5f8fd] px-3 py-2">
                  <dt className="text-[9px] uppercase tracking-[0.14em] text-ink/35">
                    Estimated departure
                  </dt>
                  <dd className="mt-0.5 font-semibold">{detail.state.estimated}</dd>
                </div>
                <div className="rounded-lg bg-[#f5f8fd] px-3 py-2">
                  <dt className="text-[9px] uppercase tracking-[0.14em] text-ink/35">
                    Estimated arrival
                  </dt>
                  <dd className="mt-0.5 font-semibold">
                    {detail.estimatedArrival}
                  </dd>
                </div>
                <div className="rounded-lg bg-[#f5f8fd] px-3 py-2">
                  <dt className="text-[9px] uppercase tracking-[0.14em] text-ink/35">
                    Baggage belt
                  </dt>
                  <dd className="mt-0.5 font-semibold">
                    Belt {(detail.flight.code.charCodeAt(4) % 8) + 1}
                  </dd>
                </div>
                <div className="rounded-lg bg-[#f5f8fd] px-3 py-2">
                  <dt className="text-[9px] uppercase tracking-[0.14em] text-ink/35">
                    Stops
                  </dt>
                  <dd className="mt-0.5 font-semibold">
                    {detail.flight.stops === 0
                      ? "Non-stop"
                      : `1 stop · ${detail.flight.via}`}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-[11.5px] text-ink/55">{detail.state.label}</p>
            </div>

            <div className="rounded-xl bg-gradient-to-b from-[#eaf2fb] to-[#f8f4ea] p-3">
              <svg viewBox="0 0 600 170" className="h-40 w-full" role="img" aria-label="Route map with scheduled position">
                <path
                  d="M 40 130 Q 300 24 560 130"
                  fill="none"
                  stroke="#0B2D50"
                  strokeOpacity="0.25"
                  strokeWidth="2"
                  strokeDasharray="4 6"
                />
                <circle cx="40" cy="130" r="5" fill="#071B35" />
                <circle cx="560" cy="130" r="5" fill="#071B35" />
                <text x="40" y="152" textAnchor="middle" fontSize="13" fill="#3d4d4a">
                  {detail.flight.from}
                </text>
                <text x="560" y="152" textAnchor="middle" fontSize="13" fill="#3d4d4a">
                  {detail.flight.to}
                </text>
                <g transform={`translate(${planeX} ${planeY}) rotate(${progress < 0.5 ? 18 : -18})`}>
                  <path
                    d="M12 0 L-6 4 L-3 0 L-6 -4 Z"
                    fill="#0B2D50"
                  />
                </g>
              </svg>
              <p className="mt-1 text-center text-[10px] uppercase tracking-[0.16em] text-ink/40">
                Estimated from the published schedule
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-xl">
            Departures · {prettyDate(date)}
          </h2>
          <p className="text-[11px] text-ink/40">
            {board.length} SkyLine and partner flights
          </p>
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl border border-ink/8 bg-white">
          <div className="hidden grid-cols-[1fr_1.3fr_1fr_1fr_0.8fr_0.6fr] gap-3 border-b border-ink/5 bg-[#f5f8fd] px-4 py-2 text-[9px] uppercase tracking-[0.14em] text-ink/40 sm:grid">
            <span>Flight</span>
            <span>Route</span>
            <span>Scheduled</span>
            <span>Estimated</span>
            <span>Gate</span>
            <span>Status</span>
          </div>
          {board.map((flight) => (
            <button
              key={flight.id}
              type="button"
              onClick={() => {
                setFlightNo(flight.code);
                setDetail({ flight, state: flight.state, estimatedArrival: flight.arrive });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="grid w-full gap-1 border-b border-ink/5 px-4 py-3 text-left text-[12px] transition last:border-b-0 hover:bg-brand/[0.04] sm:grid-cols-[1fr_1.3fr_1fr_1fr_0.8fr_0.6fr] sm:items-center sm:gap-3"
            >
              <span className="font-semibold">
                {flight.code}
                <span className="ml-1 block text-[9px] font-normal text-ink/35">
                  {flight.airline}
                </span>
              </span>
              <span className="text-ink/65">
                {flight.from} → {flight.to}
              </span>
              <span>{flight.depart}</span>
              <span className={flight.state.delayMinutes ? "text-[#a9783e]" : ""}>
                {flight.state.estimated}
              </span>
              <span>{flight.terminal} · {flight.gate}</span>
              <span
                className={`w-fit rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  flight.state.status === "Cancelled"
                    ? "bg-red-50 text-red-600"
                    : flight.state.status === "Delayed"
                      ? "bg-gold/15 text-[#7f5f22]"
                      : "bg-brand/8 text-brand"
                }`}
              >
                {flight.state.status}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
