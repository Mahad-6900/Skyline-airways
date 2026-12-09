"use client";

import { useRouter, useSearchParams } from "next/navigation";

const SORTS = [
  { key: "recommended", label: "Recommended" },
  { key: "cheapest", label: "Cheapest" },
  { key: "fastest", label: "Fastest" },
];

export default function ResultFilters({
  airlines,
  maxPrice,
}: {
  airlines: string[];
  maxPrice: number;
}) {
  const router = useRouter();
  const params = useSearchParams();

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    });
    router.push(`/book?${next.toString()}`);
  }

  const sort = params.get("sort") ?? "recommended";
  const stops = params.get("stops") ?? "any";
  const dep = params.get("dep") ?? "any";
  const airline = params.get("airline") ?? "any";
  const max = Number(params.get("max") ?? maxPrice);

  return (
    <div className="space-y-5">
      <div>
        <p className="field-label">Sort by</p>
        <div className="flex flex-wrap gap-1.5">
          {SORTS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => update({ sort: item.key === "recommended" ? null : item.key })}
              className={`rounded-lg px-3 py-1.5 text-[12px] transition ${
                sort === item.key
                  ? "bg-ink font-semibold text-ivory"
                  : "border border-ink/10 bg-white text-ink/60 hover:border-brand/40"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="field-label">Stops</p>
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "any", label: "Any" },
            { key: "0", label: "Direct" },
            { key: "1", label: "1 stop" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => update({ stops: item.key === "any" ? null : item.key })}
              className={`rounded-lg px-3 py-1.5 text-[12px] transition ${
                stops === item.key
                  ? "bg-brand font-semibold text-white"
                  : "border border-ink/10 bg-white text-ink/60 hover:border-brand/40"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="field-label">Departure time</p>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { key: "any", label: "Any time" },
            { key: "morning", label: "Morning" },
            { key: "afternoon", label: "Afternoon" },
            { key: "evening", label: "Evening" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => update({ dep: item.key === "any" ? null : item.key })}
              className={`rounded-lg px-2.5 py-1.5 text-[12px] transition ${
                dep === item.key
                  ? "border border-brand bg-brand/8 font-semibold text-brand"
                  : "border border-ink/10 bg-white text-ink/60 hover:border-brand/40"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="field-label">Airline</p>
        <select
          value={airline}
          onChange={(event) =>
            update({ airline: event.target.value === "any" ? null : event.target.value })
          }
          className="field"
        >
          <option value="any">All airlines</option>
          {airlines.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="field-label">
          Max fare · ${max}
        </p>
        <input
          type="range"
          min={100}
          max={maxPrice}
          step={10}
          value={max}
          onChange={(event) => update({ max: event.target.value })}
          className="w-full accent-[#0B2D50]"
          aria-label="Maximum fare"
        />
        <div className="mt-1 flex justify-between text-[10px] text-ink/40">
          <span>$100</span>
          <span>${maxPrice}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          const keep = new URLSearchParams();
          ["from", "to", "date", "cabin", "pax", "trip", "ret", "rfrom", "rto", "pending"].forEach(
            (key) => {
              const value = params.get(key);
              if (value) keep.set(key, value);
            },
          );
          router.push(`/book?${keep.toString()}`);
        }}
        className="w-full rounded-lg border border-ink/10 px-3 py-2 text-[12px] text-ink/55 transition hover:border-brand hover:text-brand"
      >
        Reset filters
      </button>
    </div>
  );
}
