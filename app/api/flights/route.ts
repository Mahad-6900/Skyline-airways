import { NextResponse } from "next/server";
import { FLIGHTS } from "@/lib/flights";
import { buildSeats } from "@/lib/seats";
import { bookedSeatIds } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const flights = await Promise.all(
    FLIGHTS.map(async (flight) => {
      const booked = await bookedSeatIds(flight.id);
      const seats = buildSeats(flight.id, flight.layout);
      const seatsLeft = seats.filter(
        (seat) => !seat.occupied && !booked.has(seat.id),
      ).length;

      return { ...flight, seatsLeft };
    }),
  );

  return NextResponse.json({ flights });
}
