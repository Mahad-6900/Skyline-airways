import { NextResponse } from "next/server";
import { performCheckIn } from "@/lib/server/booking";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { pnr?: string; surname?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.pnr || !body.surname) {
    return NextResponse.json(
      { error: "Enter the booking reference and the surname." },
      { status: 400 },
    );
  }

  const result = await performCheckIn(body.pnr, body.surname);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ booking: result.booking });
}
