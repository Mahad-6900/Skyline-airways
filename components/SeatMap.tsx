"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AircraftLayout, CabinName, Seat } from "@/lib/seats";

type Props = {
  layout: AircraftLayout;
  seats: Seat[];
  selected: string | null;
  loading: boolean;
  onSelect: (id: string) => void;
  lockedCabin?: CabinName;
  disableSeat?: (seat: Seat) => boolean;
};

const CABIN_ORDER: CabinName[] = ["Business", "Premium economy", "Economy"];

function cabinTint(cabin: CabinName): string {
  if (cabin === "Business")
    return "border-gold/40 bg-gold/10 text-[#6b4a1c] hover:border-gold hover:bg-gold/20";
  if (cabin === "Premium economy")
    return "border-brand/25 bg-brand-soft text-brand hover:border-sky hover:bg-sky/10";
  return "border-ink/12 bg-white text-ink/80 hover:border-sky hover:bg-sky/5";
}

export default function SeatMap({
  layout,
  seats,
  selected,
  loading,
  onSelect,
  lockedCabin,
  disableSeat,
}: Props) {
  const cabins = useMemo(
    () =>
      CABIN_ORDER.filter((cabin) =>
        layout.sections.some((section) => section.cabin === cabin),
      ),
    [layout],
  );

  const selectedSeat = seats.find((seat) => seat.id === selected) ?? null;
  const [active, setActive] = useState<CabinName>(
    lockedCabin ?? selectedSeat?.cabin ?? "Economy",
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lockedCabin && lockedCabin !== active) {
      setActive(lockedCabin);
      return;
    }
    if (selectedSeat && selectedSeat.cabin !== active) {
      setActive(selectedSeat.cabin);
    }
  }, [selectedSeat, active, lockedCabin]);

  const section = layout.sections.find((item) => item.cabin === active);
  const sectionSeats = seats.filter((seat) => seat.cabin === active);
  const rows = section
    ? Array.from(
        { length: section.toRow - section.fromRow + 1 },
        (_, index) => section.fromRow + index,
      )
    : [];

  const seatAt = (row: number, col: string) =>
    sectionSeats.find((seat) => seat.row === row && seat.col === col);

  function renderSeat(row: number, col: string) {
    const seat = seatAt(row, col);
    if (!seat) return null;

    const isSelected = seat.id === selected;
    const blocked = disableSeat ? disableSeat(seat) : false;
    const base =
      "seat relative grid place-items-center border font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/60";
    const state = seat.occupied
      ? "cursor-not-allowed border-ink/10 bg-ink/10 text-ink/25"
      : blocked
        ? "cursor-not-allowed border-ink/5 bg-ink/[0.04] text-ink/20"
        : isSelected
          ? "scale-110 border-sky bg-sky text-white shadow-lg shadow-sky/40 ring-2 ring-sky/30"
          : cabinTint(seat.cabin);

    return (
      <button
        key={seat.id}
        type="button"
        disabled={seat.occupied || blocked || loading}
        onClick={() => onSelect(seat.id)}
        aria-label={`Seat ${seat.id}, ${seat.position}${
          seat.occupied ? ", taken" : ", free"
        }`}
        aria-pressed={isSelected}
        className={`${base} ${state}`}
      >
        <span className="seat__num">{seat.id}</span>
        {isSelected && (
          <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-white" />
        )}
      </button>
    );
  }

  return (
    <div className="cabin-panel relative mx-auto w-full max-w-[640px] overflow-hidden rounded-2xl border border-ink/10 bg-gradient-to-b from-white to-[#eef4fa] shadow-[0_24px_60px_-40px_rgba(7,27,53,0.5)]">
      <div className="relative px-3 py-4 sm:px-5 sm:py-5">
        {/* Class tabs */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="flex flex-1 flex-wrap gap-1 rounded-xl border border-ink/10 bg-white/70 p-1">
            {(lockedCabin ? [lockedCabin] : cabins).map((cabin) => {
              const total = seats.filter((seat) => seat.cabin === cabin).length;
              const free = seats.filter(
                (seat) => seat.cabin === cabin && !seat.occupied,
              ).length;
              return (
                <button
                  key={cabin}
                  type="button"
                  onClick={() => setActive(cabin)}
                  className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold transition ${
                    active === cabin
                      ? "bg-brand text-white shadow-sm"
                      : "text-ink/60 hover:bg-white hover:text-ink"
                  }`}
                >
                  <span className="truncate">
                    {cabin === "Premium economy" ? "Premium" : cabin}
                  </span>
                  <span
                    className={`text-[10px] ${
                      active === cabin ? "text-white/70" : "text-ink/40"
                    }`}
                  >
                    {free}/{total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Direction indicator */}
        <div className="mb-2 flex items-center justify-between px-1 text-[10px] uppercase tracking-[0.22em] text-ink/40">
          <span className="flex items-center gap-1.5">
            <span className="text-sky">▲</span> Front of cabin
          </span>
          <span>{active}</span>
        </div>

        {/* Seat grid (scrollable) */}
        <div
          ref={scrollRef}
          className="thin-scroll max-h-[360px] overflow-auto rounded-xl border border-ink/8 bg-white/40 px-2 py-3 sm:max-h-[420px] sm:px-3"
        >
          {section && (
            <div className="mb-2 flex items-center gap-2 pl-6 pr-2">
              <div className="flex flex-1 items-center justify-center gap-3 sm:gap-4">
                {section.groups.map((group, index) => (
                  <div key={index} className="flex gap-1">
                    {group.map((col) => (
                      <span
                        key={col}
                        className="w-[30px] text-center text-[9px] font-semibold text-ink/35 sm:w-[34px]"
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            {rows.map((row) => {
              const exitRow = Boolean(section?.exitRows.includes(row));
              return (
                <div key={row} className="flex items-center gap-1.5">
                  <span className="w-6 text-right text-[9px] tabular-nums text-ink/35">
                    {row}
                  </span>
                  <div className="flex flex-1 items-center justify-center gap-2.5 sm:gap-3">
                    {section?.groups.map((group, index) => (
                      <div key={index} className="flex gap-1">
                        {group.map((col) => renderSeat(row, col))}
                      </div>
                    ))}
                  </div>
                  <span
                    className={`w-8 text-[8px] uppercase tracking-wider ${
                      exitRow ? "text-gold" : "text-transparent"
                    }`}
                  >
                    exit
                  </span>
                </div>
              );
            })}
          </div>

          <p className="mt-3 text-center text-[10px] uppercase tracking-[0.3em] text-ink/30">
            Rear galley
          </p>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-ink/55">
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border border-ink/15 bg-white" />
            Free
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border border-sky bg-sky" />
            Your seat
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border border-ink/10 bg-ink/10" />
            Taken
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border border-gold/50 bg-gold/10" />
            Business
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border border-ink/5 bg-ink/[0.04]" />
            Unavailable
          </span>
        </div>
      </div>

      {loading && (
        <div className="absolute inset-0 grid place-items-center bg-ivory/60 backdrop-blur-sm">
          <span className="rounded-full bg-white px-4 py-2 text-xs text-ink/60 shadow">
            Loading live seats…
          </span>
        </div>
      )}
    </div>
  );
}
