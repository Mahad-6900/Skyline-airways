import { NextResponse } from "next/server";
import { findFlight } from "@/lib/flights";
import { buildSeats } from "@/lib/seats";
import { bookedSeatIds } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const flightId = new URL(request.url).searchParams.get("flightId") ?? "";
  const flight = findFlight(flightId);

  if (!flight) {
    return NextResponse.json({ error: "Unknown flight." }, { status: 404 });
  }

  const booked = await bookedSeatIds(flight.id);
  const seats = buildSeats(flight.id, flight.layout).map((seat) =>
    booked.has(seat.id) ? { ...seat, occupied: true } : seat,
  );

  return NextResponse.json({
    flightId: flight.id,
    aircraft: flight.aircraft,
    seats,
    freeSeats: seats.filter((seat) => !seat.occupied).length,
  });
}
