import { NextResponse } from "next/server";
import { findFlightById, type FareClass } from "@/lib/schedule";
import { buildSeats } from "@/lib/seats";
import { seatMatchesFare, seatPrice } from "@/lib/pricing";
import { usedSeats } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const CABINS: FareClass[] = ["economy", "premium", "business", "first"];

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const flightId = params.get("flightId") ?? "";
  const cabinParam = params.get("cabin") ?? "economy";
  const cabin = (CABINS.includes(cabinParam as FareClass)
    ? cabinParam
    : "economy") as FareClass;

  const flight = findFlightById(flightId);
  if (!flight) {
    return NextResponse.json({ error: "Unknown flight." }, { status: 404 });
  }

  const taken = await usedSeats(flight.id);
  const seats = buildSeats(flight.id, flight.layout).map((seat) => ({
    ...seat,
    occupied: seat.occupied || taken.has(seat.id),
    price: seatPrice(cabin, seat),
    allowed: seatMatchesFare(cabin, seat),
  }));

  return NextResponse.json({
    flightId: flight.id,
    aircraft: flight.aircraft,
    layout: flight.layout,
    cabin,
    seats,
  });
}
