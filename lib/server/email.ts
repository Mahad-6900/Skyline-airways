import type { BookingRecord } from "./db";

/**
 * Transactional email. Sends through Resend when RESEND_API_KEY is set,
 * otherwise returns "skipped" so the booking flow is never blocked.
 */
export async function sendBookingEmail(
  booking: BookingRecord,
): Promise<"sent" | "skipped" | "failed"> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "skipped";

  const lines = [
    `Booking ${booking.pnr} is confirmed.`,
    `${booking.flight.code} · ${booking.flight.from} to ${booking.flight.to}`,
    `${booking.flight.date} at ${booking.flight.depart}`,
    `Passengers: ${booking.passengers
      .map((pax, index) => `${pax.firstName} ${pax.lastName} (${booking.seatIds[index] ?? "no seat"})`)
      .join(", ")}`,
    `Total paid: USD ${booking.amounts.total}`,
    `Manage your booking: /manage?pnr=${booking.pnr}`,
  ];

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "SkyLine Airways <onboarding@resend.dev>",
        to: [booking.email],
        subject: `Your SkyLine booking ${booking.pnr}`,
        text: lines.join("\n"),
      }),
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
