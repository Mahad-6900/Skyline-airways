"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { addDays, todayIso } from "@/lib/format";

type Place = {
  code: string;
  city: string;
  country: string;
  name: string;
  about?: string;
  image?: string;
  price: number;
  depart: string;
};

export default function DestinationExplorer({ places }: { places: Place[] }) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("All");

  const regions = ["All", ...Array.from(new Set(places.map((place) => place.country)))];

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    return places.filter(
      (place) =>
        (region === "All" || place.country === region) &&
        (!text ||
          place.city.toLowerCase().includes(text) ||
          place.country.toLowerCase().includes(text) ||
          place.code.toLowerCase().includes(text) ||
          place.name.toLowerCase().includes(text)),
    );
  }, [places, query, region]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {regions.slice(0, 8).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setRegion(item)}
              className={`rounded-full px-3 py-1.5 text-[11.5px] transition ${
                region === item
                  ? "bg-ink font-semibold text-ivory"
                  : "border border-ink/10 bg-white text-ink/60 hover:border-brand/40"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="relative sm:w-64">
          <span className="sr-only">Search destinations</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="field pl-8"
            placeholder="City, country or airport code"
          />
          <span className="pointer-events-none absolute left-3 top-[11px] text-[13px] text-ink/35">
            ⌕
          </span>
        </label>
      </div>

      {filtered.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-ink/15 bg-white p-8 text-center text-sm text-ink/50">
          No destination matches “{query}”.{" "}
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setRegion("All");
            }}
            className="font-semibold text-brand underline"
          >
            Clear the search
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((place) => (
          <article
            key={place.code}
            className="lift group overflow-hidden rounded-2xl border border-ink/8 bg-white"
          >
            <div className="relative aspect-[3/2] overflow-hidden">
              <Image
                src={place.image ?? "/images/hero-plane.jpg"}
                alt={`${place.city}, ${place.country}`}
                fill
                sizes="(max-width: 640px) 100vw, 33vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-ink/70 backdrop-blur">
                {place.code}
              </span>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl leading-tight">{place.city}</h2>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-ink/40">
                    {place.country}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-ink/35">
                    From
                  </p>
                  <p className="font-display text-xl text-brand">
                    ${place.price}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-ink/55">
                {place.about}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-ink/5 pt-3">
                <span className="text-[11px] text-ink/40">
                  {place.name} · departs {place.depart}
                </span>
                <Link
                  href={`/book?from=KHI&to=${place.code}&date=${addDays(todayIso(), 10)}&cabin=economy&pax=1`}
                  className="text-[11.5px] font-semibold text-brand hover:underline"
                >
                  Flights →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
