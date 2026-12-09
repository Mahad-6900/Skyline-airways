import { NextResponse } from "next/server";
import { searchFlights, type FareClass } from "@/lib/schedule";
import { buildSeats } from "@/lib/seats";
import { seatMatchesFare } from "@/lib/pricing";
import { usedSeats } from "@/lib/server/db";
import { isIsoDate, todayIso } from "@/lib/format";

export const dynamic = "force-dynamic";

const CABINS: FareClass[] = ["economy", "premium", "business", "first"];

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = (params.get("from") ?? "").toUpperCase();
  const to = (params.get("to") ?? "").toUpperCase();
  const date = params.get("date") ?? todayIso();

  if (!isIsoDate(date)) {
    return NextResponse.json({ error: "Use a valid date." }, { status: 400 });
  }
  if (!from || !to) {
    return NextResponse.json(
      { error: "Choose an origin and a destination." },
      { status: 400 },
    );
  }
  if (from === to) {
    return NextResponse.json(
      { error: "Origin and destination are the same." },
      { status: 400 },
    );
  }

  const flights = searchFlights({ from, to, date });
  const result = await Promise.all(
    flights.map(async (flight) => {
      const taken = await usedSeats(flight.id);
      const seats = buildSeats(flight.id, flight.layout).map((seat) =>
        taken.has(seat.id) ? { ...seat, occupied: true } : seat,
      );
      const fares = flight.fares.map((fare) => ({
        ...fare,
        seatsLeft: seats.filter(
          (seat) =>
            !seat.occupied &&
            seatMatchesFare(fare.key as FareClass, seat),
        ).length,
      }));
      return {
        ...flight,
        fares,
        seatsLeft: seats.filter((seat) => !seat.occupied).length,
      };
    }),
  );

  return NextResponse.json({ date, from, to, flights: result, cabins: CABINS });
}
