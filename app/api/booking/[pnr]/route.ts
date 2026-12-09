import { NextResponse } from "next/server";
import {
  addBaggage,
  cancelBooking,
  changeSeat,
  lookupBooking,
} from "@/lib/server/booking";
import { readDb } from "@/lib/server/db";
import { buildSeats } from "@/lib/seats";
import { seatMatchesFare, seatPrice } from "@/lib/pricing";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ pnr: string }> };

export async function GET(request: Request, { params }: Params) {
  const { pnr } = await params;
  const surname = new URL(request.url).searchParams.get("surname") ?? "";
  const booking = await lookupBooking(pnr, surname);

  if (!booking) {
    return NextResponse.json(
      { error: "No booking matches that reference and surname." },
      { status: 404 },
    );
  }

  const taken = new Set(
    (await readDb()).bookings
      .filter(
        (item) => item.flight.id === booking.flight.id && item.status !== "cancelled",
      )
      .flatMap((item) => item.seatIds),
  );

  const seats = buildSeats(booking.flight.id, booking.flight.layout).map(
    (seat) => ({
      ...seat,
      occupied: seat.occupied || (taken.has(seat.id) && !booking.seatIds.includes(seat.id)),
      price: seatPrice(booking.cabin, seat),
      allowed: seatMatchesFare(booking.cabin, seat),
    }),
  );

  return NextResponse.json({ booking, seats });
}

export async function POST(request: Request, { params }: Params) {
  const { pnr } = await params;

  let body: {
    surname?: string;
    action?: string;
    seatId?: string;
    passengerIndex?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const surname = body.surname ?? "";
  if (!surname) {
    return NextResponse.json({ error: "Enter the surname." }, { status: 400 });
  }

  if (body.action === "cancel") {
    const result = await cancelBooking(pnr, surname);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ booking: result.booking, refund: result.refund });
  }

  if (body.action === "add-bag") {
    const result = await addBaggage(pnr, surname);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ booking: result.booking });
  }

  if (body.action === "change-seat") {
    const index = Number(body.passengerIndex ?? 0);
    const result = await changeSeat(pnr, surname, index, body.seatId ?? "");
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ booking: result.booking });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
