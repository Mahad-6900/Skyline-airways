import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import ResultFilters from "@/components/site/ResultFilters";
import { airport } from "@/lib/airports";
import { buildSeats } from "@/lib/seats";
import { seatMatchesFare } from "@/lib/pricing";
import { usedSeats } from "@/lib/server/db";
import { searchFlights, fareInfo, type FareClass } from "@/lib/schedule";
import {
  addDays,
  isIsoDate,
  money,
  prettyDate,
  shortDate,
  todayIso,
} from "@/lib/format";

export const dynamic = "force-dynamic";

const CABINS: FareClass[] = ["economy", "premium", "business", "first"];

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function inWindow(depart: string, window: string): boolean {
  const hour = Number(depart.slice(0, 2));
  if (window === "morning") return hour >= 5 && hour < 12;
  if (window === "afternoon") return hour >= 12 && hour < 17;
  if (window === "evening") return hour >= 17 || hour < 5;
  return true;
}

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const from = (one(params, "from") ?? "KHI").toUpperCase();
  const to = (one(params, "to") ?? "DXB").toUpperCase();
  const dateParam = one(params, "date");
  const date = isIsoDate(dateParam) ? dateParam : addDays(todayIso(), 1);
  const cabinParam = one(params, "cabin");
  const cabin = (CABINS.includes(cabinParam as FareClass)
    ? cabinParam
    : "economy") as FareClass;
  const pax = Math.min(4, Math.max(1, Number(one(params, "pax") ?? 1) || 1));
  const trip = one(params, "trip") ?? "oneway";
  const sort = one(params, "sort") ?? "recommended";
  const stops = one(params, "stops") ?? "any";
  const depWindow = one(params, "dep") ?? "any";
  const airlineFilter = one(params, "airline") ?? "any";
  const maxParam = Number(one(params, "max") ?? 0);

  const origin = airport(from);
  const destination = airport(to);

  let pending: Array<{ from: string; to: string; date: string }> = [];
  try {
    const raw = one(params, "pending");
    if (raw) pending = JSON.parse(decodeURIComponent(raw));
  } catch {
    pending = [];
  }

  const base = searchFlights({ from, to, date });
  const flights = await Promise.all(
    base.map(async (flight) => {
      const taken = await usedSeats(flight.id);
      const seats = buildSeats(flight.id, flight.layout).map((seat) =>
        taken.has(seat.id) ? { ...seat, occupied: true } : seat,
      );
      const fares = flight.fares.map((fare) => ({
        ...fare,
        seatsLeft: seats.filter(
          (seat) => !seat.occupied && seatMatchesFare(fare.key as FareClass, seat),
        ).length,
      }));
      const selected = fares.find((fare) => fare.key === cabin);
      return {
        ...flight,
        fares,
        seatsLeft: seats.filter((seat) => !seat.occupied).length,
        price: selected?.price ?? fares[0]?.price ?? 0,
        cabinAvailable: Boolean(selected),
      };
    }),
  );

  const airlines = Array.from(new Set(flights.map((flight) => flight.airline)));
  const priceCeiling = Math.max(
    200,
    ...flights.map((flight) => flight.price),
  );

  let visible = flights.filter(
    (flight) =>
      (stops === "any" || flight.stops === Number(stops)) &&
      inWindow(flight.depart, depWindow) &&
      (airlineFilter === "any" || flight.airline === airlineFilter) &&
      (!maxParam || flight.price <= maxParam),
  );

  visible = [...visible].sort((a, b) => {
    if (sort === "cheapest") return a.price - b.price;
    if (sort === "fastest") return a.minutes - b.minutes;
    const score = (flight: typeof a) =>
      flight.price / 100 + flight.minutes / 120 + flight.stops * 2;
    return score(a) - score(b);
  });

  const dateChips = [-1, 0, 1, 2, 3, 4].map((offset) => addDays(date, offset));

  function queryFor(next: Record<string, string | number | undefined>) {
    const search = new URLSearchParams({
      from,
      to,
      date,
      cabin,
      pax: String(pax),
      trip,
    });
    Object.entries(next).forEach(([key, value]) => {
      if (value !== undefined && value !== "") search.set(key, String(value));
    });
    return `/book?${search.toString()}`;
  }

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />

      <section className="border-b border-ink/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-ink/40">
                {prettyDate(date)} · {pax} adult{pax > 1 ? "s" : ""} ·{" "}
                {fareInfo(cabin).label}
              </p>
              <h1 className="mt-1.5 flex flex-wrap items-baseline gap-2 font-display text-3xl">
                {origin?.city ?? from}
                <span className="text-brand">→</span>
                {destination?.city ?? to}
              </h1>
              <p className="mt-1 text-[12px] text-ink/45">
                {origin?.name} ({from}) to {destination?.name} ({to})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/" className="btn btn-ghost py-2 text-[12px]">
                Change search
              </Link>
              {trip !== "oneway" && (
                <span className="rounded-lg bg-gold/10 px-3 py-2 text-[11px] text-[#7f5f22]">
                  {trip === "multi" ? "Next leg" : "Return"}:{" "}
                  {shortDate(one(params, "ret") ?? "")}
                </span>
              )}
            </div>
          </div>

          <div className="hide-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
            {dateChips.map((chip) => (
              <Link
                key={chip}
                href={queryFor({ date: chip, sort: undefined })}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11.5px] transition ${
                  chip === date
                    ? "border-brand bg-brand text-white"
                    : "border-ink/10 bg-[#f5f8fd] text-ink/60 hover:border-brand/40"
                }`}
              >
                {chip === date ? "Selected · " : ""}
                {shortDate(chip)}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {trip === "round" && one(params, "rfrom") && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold/30 bg-[#FCF4E6] px-4 py-3">
            <p className="text-[12px] text-ink/65">
              Return leg: {one(params, "rfrom")} → {one(params, "rto")} on{" "}
              {shortDate(one(params, "ret") ?? "")}. Each leg is booked
              separately.
            </p>
            <Link
              href={`/book?from=${one(params, "rfrom")}&to=${one(params, "rto")}&date=${one(params, "ret")}&cabin=${cabin}&pax=${pax}`}
              className="text-[11.5px] font-semibold text-brand hover:underline"
            >
              Book the return leg →
            </Link>
          </div>
        </div>
      )}

      {pending.length > 0 && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="rounded-2xl border border-gold/30 bg-[#FCF4E6] p-4">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#7f5f22]">
              Multi-city trip · leg 1 of {pending.length + 1}
            </p>
            <p className="mt-1 text-[12.5px] text-ink/65">
              Book this leg, then continue. Remaining legs:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {pending.map((leg, index) => (
                <Link
                  key={`${leg.from}-${leg.to}-${index}`}
                  href={`/book?from=${leg.from}&to=${leg.to}&date=${leg.date}&cabin=${cabin}&pax=${pax}`}
                  className="rounded-lg border border-ink/10 bg-white px-3 py-1.5 text-[11.5px] font-medium text-ink/70 hover:border-brand hover:text-brand"
                >
                  Leg {index + 2}: {leg.from} → {leg.to} · {shortDate(leg.date)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto mb-16 mt-6 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-ink/8 bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Filters</p>
              <span className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                {visible.length} flights
              </span>
            </div>
            <div className="mt-4">
              <ResultFilters airlines={airlines} maxPrice={priceCeiling} />
            </div>
          </div>
          <div className="mt-3 rounded-2xl border border-ink/8 bg-[#E8F6FD] p-4 text-[11.5px] leading-relaxed text-ink/60">
            Fares include taxes. Baggage depends on the cabin you choose.
            Prices are per adult, one way.
          </div>
        </aside>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] text-ink/50">
              {visible.length} flight{visible.length === 1 ? "" : "s"} ·{" "}
              {fareInfo(cabin).label} prices
            </p>
            <p className="text-[11px] text-ink/35">
              Live seat counts · current inventory
            </p>
          </div>

          {visible.length === 0 && (
            <div className="rounded-2xl border border-dashed border-ink/15 bg-white p-8 text-center">
              <p className="font-display text-2xl">No flights match.</p>
              <p className="mt-2 text-[13px] text-ink/55">
                Change the filters, or try another date.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {dateChips.slice(1, 4).map((chip) => (
                  <Link
                    key={chip}
                    href={queryFor({ date: chip })}
                    className="rounded-lg border border-ink/10 px-3 py-1.5 text-[12px] hover:border-brand hover:text-brand"
                  >
                    {shortDate(chip)}
                  </Link>
                ))}
                <Link href="/" className="rounded-lg bg-brand px-3 py-1.5 text-[12px] font-semibold text-white">
                  New search
                </Link>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {visible.map((flight) => (
              <article
                key={flight.id}
                className="lift overflow-hidden rounded-2xl border border-ink/8 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/5 px-4 py-2.5 sm:px-5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand/10 text-[10px] font-bold text-brand">
                      {flight.airline
                        .split(" ")
                        .map((word) => word[0])
                        .join("")
                        .slice(0, 2)}
                    </span>
                    <span className="text-[12px] font-medium">{flight.airline}</span>
                    <span className="text-[11px] text-ink/35">{flight.code}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px]">
                    {flight.stops === 0 ? (
                      <span className="rounded bg-brand/8 px-2 py-0.5 font-medium text-brand">
                        Direct
                      </span>
                    ) : (
                      <span className="rounded bg-gold/15 px-2 py-0.5 text-[#7f5f22]">
                        1 stop · {flight.via}
                      </span>
                    )}
                    <span className="text-ink/40">{flight.aircraft}</span>
                  </div>
                </div>

                <div className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[1fr_auto]">
                  <div>
                    <div className="flex items-center gap-3 sm:gap-5">
                      <div>
                        <p className="font-display text-2xl leading-none">
                          {flight.depart}
                        </p>
                        <p className="mt-1 text-[11px] text-ink/45">
                          {flight.from} · {origin?.city}
                        </p>
                      </div>
                      <div className="min-w-[80px] flex-1">
                        <p className="text-center text-[10px] text-ink/40">
                          {Math.floor(flight.minutes / 60)}h{" "}
                          {flight.minutes % 60 ? `${flight.minutes % 60}m` : ""}
                        </p>
                        <div className="mt-1 flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                          <span className="route-line h-px flex-1" />
                          <span className="text-[10px] text-brand">✈</span>
                          <span className="route-line h-px flex-1" />
                          <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                        </div>
                        <p className="mt-1 text-center text-[10px] text-ink/35">
                          {flight.stops === 0 ? "Non-stop" : `via ${flight.via}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-2xl leading-none">
                          {flight.arrive}
                          {flight.arriveDayOffset > 0 && (
                            <span className="ml-0.5 align-super text-[10px] text-gold">
                              +1
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-[11px] text-ink/45">
                          {flight.to} · {destination?.city}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink/45">
                      <span>{flight.fares[0]?.checked ?? "23 kg bag"}</span>
                      <span>{flight.terminal} · gate {flight.gate}</span>
                      <span>
                        {flight.seatsLeft} seat{flight.seatsLeft === 1 ? "" : "s"}{" "}
                        free
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row items-end justify-between gap-3 border-t border-dashed border-ink/10 pt-3 lg:w-[190px] lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                        {fareInfo(cabin).label} from
                      </p>
                      <p className="font-display text-3xl leading-none text-brand">
                        {money(flight.price)}
                      </p>
                      <p className="mt-1 text-[10px] text-ink/40">
                        per adult · taxes included
                      </p>
                    </div>
                    <Link
                      href={`/checkout/${flight.id}?cabin=${cabin}&pax=${pax}`}
                      className="btn btn-primary shrink-0 px-4 py-2 text-[12px]"
                    >
                      Select
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-ink/8 bg-white p-5">
            <p className="text-[12px] font-semibold">Fare rules at a glance</p>
            <div className="mt-3 grid gap-2 text-[11.5px] text-ink/55 sm:grid-cols-2">
              <p>Economy · 23 kg bag · $60 change fee · non-refundable</p>
              <p>Premium · 2 × 23 kg · $35 change · partial refund</p>
              <p>Business · 2 × 32 kg · free change · fully refundable</p>
              <p>First · 3 × 32 kg · free change · fully refundable</p>
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}
