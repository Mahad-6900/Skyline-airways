
"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AIRPORTS } from "@/lib/airports";
import { addDays, todayIso } from "@/lib/format";

type Trip = "oneway" | "round" | "multi";
type Leg = { from: string; to: string; date: string };

const CABINS = [
  { key: "economy", label: "Economy" },
  { key: "premium", label: "Premium Economy" },
  { key: "business", label: "Business" },
  { key: "first", label: "First" },
];

function AirportField({
  label,
  value,
  exclude,
  onChange,
}: {
  label: string;
  value: string;
  exclude?: string;
  onChange: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selected = AIRPORTS.find((item) => item.code === value);

  const matches = useMemo(() => {
    const text = query.trim().toLowerCase();

    return AIRPORTS.filter(
      (item) =>
        item.code !== exclude &&
        (!text ||
          item.city.toLowerCase().includes(text) ||
          item.code.toLowerCase().includes(text) ||
          item.country.toLowerCase().includes(text) ||
          item.name.toLowerCase().includes(text)),
    ).slice(0, 7);
  }, [query, exclude]);

  return (
    <div className="relative w-full min-w-0">
      <span className="field-label">{label}</span>

      <input
        value={
          open
            ? query
            : selected
              ? `${selected.city} (${selected.code})`
              : ""
        }
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        onBlur={() => {
          blurTimer.current = setTimeout(() => setOpen(false), 140);
        }}
        placeholder="City or airport"
        className="field block w-full min-w-0 max-w-full pr-8"
        aria-label={`${label} airport`}
        autoComplete="off"
      />

      <span className="pointer-events-none absolute bottom-3 right-3 text-[10px] text-ink/35">
        ▾
      </span>

      {open && (
        <div className="dropdown-in absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-ink/10 bg-white p-1 shadow-2xl shadow-ink/15">
          {matches.length === 0 && (
            <p className="px-3 py-2 text-xs text-ink/45">
              No airport found.
            </p>
          )}

          {matches.map((item) => (
            <button
              key={item.code}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (blurTimer.current) clearTimeout(blurTimer.current);
                onChange(item.code);
                setOpen(false);
              }}
              className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-brand/8"
            >
              <span className="min-w-0">
                <span className="font-medium">{item.city}</span>
                <span className="ml-1.5 text-[11px] text-ink/45">
                  {item.name}
                </span>
              </span>

              <span className="shrink-0 rounded bg-ink/5 px-1.5 py-0.5 text-[10px] font-semibold text-ink/60">
                {item.code}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function FlightSearchPanel({
  compact = false,
  preset,
}: {
  compact?: boolean;
  preset?: Partial<Leg> & { cabin?: string };
}) {
  const router = useRouter();

  const [trip, setTrip] = useState<Trip>("oneway");

  const [legs, setLegs] = useState<Leg[]>([
    {
      from: preset?.from ?? "KHI",
      to: preset?.to ?? "DXB",
      date: preset?.date ?? addDays(todayIso(), 7),
    },
    { from: "DXB", to: "KHI", date: addDays(todayIso(), 14) },
    { from: "DXB", to: "IST", date: addDays(todayIso(), 21) },
  ]);

  const [cabin, setCabin] = useState(preset?.cabin ?? "economy");
  const [adults, setAdults] = useState(1);
  const [error, setError] = useState<string | null>(null);

  function updateLeg(index: number, patch: Partial<Leg>) {
    setLegs((current) =>
      current.map((leg, i) => (i === index ? { ...leg, ...patch } : leg)),
    );
  }

  function swap() {
    updateLeg(0, { from: legs[0].to, to: legs[0].from });
  }

  function submit() {
    const first = legs[0];

    if (!first.from || !first.to) {
      setError("Choose an origin and a destination.");
      return;
    }

    if (first.from === first.to) {
      setError("Origin and destination must be different.");
      return;
    }

    if (!first.date) {
      setError("Choose a departure date.");
      return;
    }

    if (!compact && trip !== "oneway" && !legs[1].date) {
      setError("Choose the return date.");
      return;
    }

    setError(null);

    const params = new URLSearchParams({
      from: first.from,
      to: first.to,
      date: first.date,
      cabin,
      pax: String(adults),
      trip,
    });

    if (trip !== "oneway" && legs[1]) {
      params.set("ret", legs[1].date);
      params.set("rfrom", legs[1].from);
      params.set("rto", legs[1].to);
    }

    if (trip === "multi" && legs[2]) {
      params.set(
        "pending",
        encodeURIComponent(
          JSON.stringify([
            {
              from: legs[1].from,
              to: legs[1].to,
              date: legs[1].date,
            },
            {
              from: legs[2].from,
              to: legs[2].to,
              date: legs[2].date,
            },
          ]),
        ),
      );
    }

    router.push(`/book?${params.toString()}`);
  }

  return (
    <div
      className={`panel w-full min-w-0 max-w-full rounded-2xl p-3 sm:p-4 ${
        compact ? "" : "rounded-[22px]"
      }`}
    >
      {/* Trip selection */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div
          className="flex max-w-full rounded-full bg-[#E8F4FB] p-1 text-[11.5px]"
          role="tablist"
          aria-label="Trip type"
        >
          {[
            { key: "oneway", label: "One way" },
            { key: "round", label: "Round trip" },
            { key: "multi", label: "Multi-city" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={trip === item.key}
              onClick={() => setTrip(item.key as Trip)}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 transition ${
                trip === item.key
                  ? "bg-white font-semibold text-ink shadow-sm"
                  : "text-ink/55 hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="text-[11px] text-ink/40">
          Live seat availability · instant confirmation
        </p>
      </div>

      {/* Main flight fields */}
      <div className="mt-3 grid min-w-0 gap-2.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,1.5fr)_auto] md:items-end">
        <AirportField
          label="From"
          value={legs[0].from}
          exclude={legs[0].to}
          onChange={(code) => updateLeg(0, { from: code })}
        />

        <button
          type="button"
          onClick={swap}
          aria-label="Swap origin and destination"
          className="mb-1 hidden h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/10 bg-white text-ink/50 transition hover:rotate-180 hover:border-brand hover:text-brand md:grid"
        >
          ⇄
        </button>

        <AirportField
          label="To"
          value={legs[0].to}
          exclude={legs[0].from}
          onChange={(code) => updateLeg(0, { to: code })}
        />

        {/* Date fields: stack on narrow mobile screens */}
        <div className="grid min-w-0 grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          <div className="min-w-0">
            <span className="field-label">Depart</span>
            <input
              type="date"
              value={legs[0].date}
              min={todayIso()}
              onChange={(event) =>
                updateLeg(0, { date: event.target.value })
              }
              className="field flight-date-field block w-full min-w-0 max-w-full px-2"
              aria-label="Departure date"
            />
          </div>

          <div className="min-w-0">
            <span className="field-label">Return</span>
            <input
              type="date"
              value={legs[1]?.date ?? ""}
              min={legs[0].date}
              disabled={trip === "oneway"}
              onChange={(event) =>
                updateLeg(1, { date: event.target.value })
              }
              className="field flight-date-field block w-full min-w-0 max-w-full px-2 disabled:opacity-40"
              aria-label="Return date"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={submit}
          className="btn btn-primary h-[42px] w-full min-w-0 px-4 md:w-auto md:px-6"
        >
          Search flights
          <span aria-hidden>→</span>
        </button>
      </div>

      {/* Passenger and cabin selectors */}
      <div className="mt-2.5 grid min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <label className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-ink/10 bg-[#f5f8fd] px-2.5 py-2 text-[12px] text-ink/60">
          <span className="shrink-0 whitespace-nowrap text-ink/40">
            Pax
          </span>

          <select
            value={adults}
            onChange={(event) => setAdults(Number(event.target.value))}
            className="w-full min-w-0 bg-transparent text-right text-[12px] font-medium text-ink outline-none"
            aria-label="Passengers"
          >
            {[1, 2, 3, 4].map((count) => (
              <option key={count} value={count}>
                {count} adult{count > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-ink/10 bg-[#f5f8fd] px-2.5 py-2 text-[12px] text-ink/60">
          <span className="shrink-0 whitespace-nowrap text-ink/40">
            Cabin
          </span>

          <select
            value={cabin}
            onChange={(event) => setCabin(event.target.value)}
            className="w-full min-w-0 bg-transparent text-right text-[12px] font-medium text-ink outline-none"
            aria-label="Cabin class"
          >
            {CABINS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        {trip !== "oneway" && (
          <span className="col-span-2 rounded-lg bg-gold/10 px-2.5 py-1.5 text-[11px] text-[#7f5f22] sm:col-span-1">
            {trip === "multi"
              ? "Each leg is booked as a separate booking."
              : "The return leg is booked as a separate booking."}
          </span>
        )}
      </div>

      {/* Return or multi-city leg */}
      {trip !== "oneway" && (
        <div className="mt-3 grid min-w-0 gap-2 rounded-xl border border-dashed border-ink/10 bg-[#f5f8fd] p-3 sm:grid-cols-2">
          <div className="text-[10px] uppercase tracking-[0.2em] text-ink/40 sm:col-span-2">
            {trip === "multi" ? "Second leg" : "Return leg"}
          </div>

          <AirportField
            label="From"
            value={legs[1].from}
            onChange={(code) => updateLeg(1, { from: code })}
          />

          <div className="grid min-w-0 grid-cols-1 gap-2 min-[420px]:grid-cols-2">
            <AirportField
              label="To"
              value={legs[1].to}
              onChange={(code) => updateLeg(1, { to: code })}
            />

            <div className="min-w-0">
              <span className="field-label">Date</span>
              <input
                type="date"
                value={legs[1].date}
                min={legs[0].date}
                onChange={(event) =>
                  updateLeg(1, { date: event.target.value })
                }
                className="field flight-date-field block w-full min-w-0 max-w-full px-2"
              />
            </div>
          </div>

          {trip === "multi" && (
            <>
              <div className="text-[10px] uppercase tracking-[0.2em] text-ink/40 sm:col-span-2">
                Third leg
              </div>

              <AirportField
                label="From"
                value={legs[2]?.from ?? "DXB"}
                onChange={(code) => updateLeg(2, { from: code })}
              />

              <div className="grid min-w-0 grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                <AirportField
                  label="To"
                  value={legs[2]?.to ?? "IST"}
                  onChange={(code) => updateLeg(2, { to: code })}
                />

                <div className="min-w-0">
                  <span className="field-label">Date</span>
                  <input
                    type="date"
                    value={legs[2]?.date ?? addDays(todayIso(), 21)}
                    min={legs[0].date}
                    onChange={(event) =>
                      updateLeg(2, { date: event.target.value })
                    }
                    className="field flight-date-field block w-full min-w-0 max-w-full px-2"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
