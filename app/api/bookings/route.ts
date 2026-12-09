import { NextResponse } from "next/server";
import { findFlight } from "@/lib/flights";
import { buildSeats } from "@/lib/seats";
import {
  bookedSeatIds,
  createBooking,
  makePnr,
  recentBookings,
} from "@/lib/server/store";

export const dynamic = "force-dynamic";

type Body = {
  flightId?: string;
  seatId?: string;
  name?: string;
  email?: string;
};

export async function GET() {
  const bookings = await recentBookings(50);
  // Public summary only. References and passenger data stay private.
  return NextResponse.json({ count: bookings.length });
}

export async function POST(request: Request) {
  let body: Body;

  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const flight = findFlight(body.flightId ?? "");
  const seatId = (body.seatId ?? "").toUpperCase();
  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim();

  if (!flight) {
    return NextResponse.json({ error: "Unknown flight." }, { status: 404 });
  }
  if (name.length < 2) {
    return NextResponse.json(
      { error: "Enter the passenger name." },
      { status: 400 },
    );
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const seat = buildSeats(flight.id, flight.layout).find(
    (item) => item.id === seatId,
  );
  if (!seat) {
    return NextResponse.json({ error: "Unknown seat." }, { status: 400 });
  }
  if (seat.occupied) {
    return NextResponse.json(
      { error: "That seat is already taken." },
      { status: 409 },
    );
  }

  const booked = await bookedSeatIds(flight.id);
  if (booked.has(seat.id)) {
    return NextResponse.json(
      { error: "That seat is already taken." },
      { status: 409 },
    );
  }

  const record = {
    pnr: makePnr(),
    flightId: flight.id,
    flightCode: flight.code,
    seatId: seat.id,
    name,
    email,
    total: flight.price + seat.extra,
    gate: flight.gate,
    createdAt: new Date().toISOString(),
  };

  const result = await createBooking(record);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  return NextResponse.json({ booking: record }, { status: 201 });
}
