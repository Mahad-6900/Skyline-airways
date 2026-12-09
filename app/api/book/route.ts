import { NextResponse } from "next/server";
import { createBooking, type CreateBookingInput } from "@/lib/server/booking";
import { getCurrentUser, publicUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: Partial<CreateBookingInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const user = await getCurrentUser();
  const result = await createBooking({
    flightId: body.flightId ?? "",
    cabin: body.cabin ?? "economy",
    passengers: body.passengers ?? [],
    seatIds: body.seatIds ?? [],
    services: body.services ?? {},
    promo: body.promo,
    email: body.email ?? "",
    phone: body.phone ?? "",
    userId: user?.id,
    payment: body.payment ?? { number: "", name: "", expiry: "", cvc: "", method: "Credit card" },
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(
    {
      booking: result.booking,
      email: result.email,
      user: user ? publicUser(user) : null,
    },
    { status: 201 },
  );
}
