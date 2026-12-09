import { NextResponse } from "next/server";
import { findFlightById, type FareClass } from "@/lib/schedule";
import { priceBooking } from "@/lib/server/booking";
import type { ExtraKey } from "@/lib/pricing";

export const dynamic = "force-dynamic";

const CABINS: FareClass[] = ["economy", "premium", "business", "first"];

export async function POST(request: Request) {
  let body: {
    flightId?: string;
    cabin?: string;
    passengers?: number;
    seats?: string[];
    services?: Partial<Record<ExtraKey, number>>;
    promo?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const flight = findFlightById(body.flightId ?? "");
  if (!flight) {
    return NextResponse.json({ error: "Unknown flight." }, { status: 404 });
  }
  if (!CABINS.includes(body.cabin as FareClass)) {
    return NextResponse.json({ error: "Unknown cabin." }, { status: 400 });
  }

  const passengers = Math.min(4, Math.max(1, Number(body.passengers) || 1));
  const pricing = await priceBooking({
    flight,
    cabin: body.cabin as FareClass,
    passengers,
    seats: (body.seats ?? []).map((seat) => seat.toUpperCase()),
    services: body.services ?? {},
    promo: body.promo,
  });

  if (!pricing) {
    return NextResponse.json({ error: "Fare not available." }, { status: 400 });
  }

  return NextResponse.json({
    fare: pricing.fare,
    amounts: pricing.amounts,
    services: pricing.services,
    promo: pricing.promoCode ?? null,
    promoApplied: Boolean(pricing.promoCode),
  });
}
