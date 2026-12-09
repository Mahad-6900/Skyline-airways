import { NextResponse } from "next/server";
import { findBookingByPnr } from "@/lib/server/db";
import { buildPdf, type PdfLine } from "@/lib/server/pdf";
import { airport } from "@/lib/airports";
import { prettyDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ pnr: string }> };

export async function GET(request: Request, { params }: Params) {
  const { pnr } = await params;
  const booking = await findBookingByPnr(pnr);

  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (booking.status === "cancelled") {
    return NextResponse.json(
      { error: "A cancelled booking has no e-ticket." },
      { status: 409 },
    );
  }

  const from = airport(booking.flight.from);
  const to = airport(booking.flight.to);
  const lines: PdfLine[] = [];
  let y = 790;

  const push = (
    text: string,
    options: Partial<PdfLine> = {},
  ) => {
    lines.push({ text, y, ...options });
    y -= (options.size ?? 11) + 9;
  };

  push("SKYLINE AIRWAYS", { size: 20, bold: true, color: [0.06, 0.42, 0.37] });
  push("Electronic ticket and itinerary", { size: 10, color: [0.4, 0.4, 0.4] });
  y -= 10;
  push(`Booking reference  ${booking.pnr}`, { size: 13, bold: true });
  push(`Status  ${booking.status === "checked-in" ? "Checked in" : "Confirmed"}`);
  push(`Issued  ${new Date(booking.createdAt).toISOString().slice(0, 10)}`);
  y -= 12;

  push("FLIGHT", { size: 11, bold: true, color: [0.06, 0.42, 0.37] });
  push(
    `${booking.flight.code}  ${booking.flight.from} ${from?.city ?? ""}  ->  ${
      booking.flight.to
    } ${to?.city ?? ""}`,
    { size: 13, bold: true },
  );
  push(`${prettyDate(booking.flight.date)}  Depart ${booking.flight.depart}  Arrive ${booking.flight.arrive}`);
  push(
    `Aircraft ${booking.flight.aircraft}   Terminal ${booking.flight.terminal}   Gate ${booking.flight.gate}`,
  );
  push(`Cabin ${booking.fareLabel}   Baggage ${booking.passengers.length > 0 ? "see fare rules" : "-"}`);
  y -= 12;

  push("PASSENGERS", { size: 11, bold: true, color: [0.06, 0.42, 0.37] });
  booking.passengers.forEach((pax, index) => {
    push(
      `${pax.firstName} ${pax.lastName}   Seat ${booking.seatIds[index] ?? "-"}   ${pax.type}   Meal ${pax.meal}`,
    );
  });
  y -= 12;

  push("FARE AND PAYMENT", { size: 11, bold: true, color: [0.06, 0.42, 0.37] });
  push(`Fare            USD ${booking.amounts.fare}`);
  push(`Taxes and fees  USD ${booking.amounts.taxes}`);
  if (booking.amounts.seats > 0) push(`Seats           USD ${booking.amounts.seats}`);
  booking.services.forEach((service) => {
    push(`${service.label} (${service.qty})  USD ${service.price}`);
  });
  if (booking.amounts.discount > 0) {
    push(`Promo ${booking.promo ?? ""}  -USD ${booking.amounts.discount}`);
  }
  push(`TOTAL PAID      USD ${booking.amounts.total}`, { size: 13, bold: true });
  push(
    `Paid by ${booking.payment.brand} ending ${booking.payment.last4} on ${booking.payment.paidAt.slice(0, 10)}`,
    { size: 9, color: [0.4, 0.4, 0.4] },
  );
  y -= 16;

  push("IMPORTANT", { size: 11, bold: true, color: [0.06, 0.42, 0.37] });
  push("Check-in opens 48 hours and closes 45 minutes before departure.", { size: 9 });
  push("Bring a valid passport. Baggage rules follow your fare class.", { size: 9 });
  push("Booking confirmation. Card details are not stored.", { size: 9, color: [0.55, 0.38, 0.2] });

  const pdf = buildPdf(lines);

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="SkyLine-${booking.pnr}-ticket.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
