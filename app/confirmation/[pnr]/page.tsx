import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { SkyLineMark } from "@/components/site/Logo";
import { findBookingByPnr } from "@/lib/server/db";
import { airport } from "@/lib/airports";
import { money, prettyDate, addMinutes } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ pnr: string }>;
}) {
  const { pnr } = await params;
  const booking = await findBookingByPnr(pnr);
  if (!booking) notFound();

  const from = airport(booking.flight.from);
  const to = airport(booking.flight.to);
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);
  const checkedIn = booking.status === "checked-in";
  const cancelled = booking.status === "cancelled";

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 pb-20 pt-10 sm:px-6">
        <div className="text-center">
          <span
            className={`inline-grid h-14 w-14 place-items-center rounded-full text-2xl ${
              cancelled
                ? "bg-red-50 text-red-600"
                : "bg-brand/10 text-brand"
            }`}
          >
            {cancelled ? "✕" : "✓"}
          </span>
          <p className="mt-4 text-[11px] uppercase tracking-[0.3em] text-ink/40">
            {cancelled ? "Booking cancelled" : "Payment successful"}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl">
            {cancelled ? "This booking is cancelled." : "You are booked."}
          </h1>
          <p className="mt-2 text-sm text-ink/55">
            Booking reference{" "}
            <span className="rounded bg-ink px-2 py-0.5 font-mono text-sm tracking-[0.14em] text-ivory">
              {booking.pnr}
            </span>{" "}
            · surname {booking.surname}
          </p>
        </div>

        <div className="mt-8 overflow-hidden rounded-[24px] border border-ink/10 bg-white shadow-[0_30px_70px_-46px_rgba(10,27,51,0.5)]">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#071B35] px-6 py-4 text-ivory">
                            <div className="flex items-center gap-3">
                  <SkyLineMark light size={34} />
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.26em] text-ivory/45">
                      {checkedIn ? "Boarding pass is ready" : "E-ticket itinerary"}
                    </p>
                    <p className="mt-0.5 font-display text-lg tracking-[0.04em]">
                      {booking.flight.airline}
                    </p>
                  </div>
                </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.18em] text-ivory/45">
                Status
              </p>
              <p className="text-sm font-semibold">
                {cancelled
                  ? "Cancelled"
                  : checkedIn
                    ? "Checked in"
                    : "Confirmed"}
              </p>
            </div>
          </div>

          <div className="p-6">
            <div className="flex items-center gap-4">
              <div>
                <p className="font-display text-4xl leading-none">
                  {booking.flight.from}
                </p>
                <p className="mt-1 text-[11px] text-ink/45">{from?.city}</p>
                <p className="text-[11px] font-medium">{booking.flight.depart}</p>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                  <span className="route-line h-px flex-1" />
                  <span className="text-[11px] text-brand">✈</span>
                  <span className="route-line h-px flex-1" />
                  <span className="h-1.5 w-1.5 rounded-full bg-ink/20" />
                </div>
                <p className="mt-1 text-center text-[10px] text-ink/40">
                  {Math.floor(booking.flight.minutes / 60)}h{" "}
                  {booking.flight.minutes % 60
                    ? `${booking.flight.minutes % 60}m`
                    : ""}{" "}
                  · {booking.flight.code}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-4xl leading-none">
                  {booking.flight.to}
                </p>
                <p className="mt-1 text-[11px] text-ink/45">{to?.city}</p>
                <p className="text-[11px] font-medium">
                  {booking.flight.arrive}
                  {booking.flight.arriveDayOffset > 0 && (
                    <span className="ml-0.5 align-super text-[9px] text-gold">+1</span>
                  )}
                </p>
              </div>
            </div>

            <p className="mt-4 text-center text-[12px] text-ink/55">
              {prettyDate(booking.flight.date)} · {booking.flight.aircraft} ·
              Terminal {booking.flight.terminal} · Gate {booking.flight.gate}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink/5 pt-5 text-[13px] sm:grid-cols-4">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                  Cabin
                </dt>
                <dd className="mt-0.5 font-medium">{booking.fareLabel}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                  Passengers
                </dt>
                <dd className="mt-0.5 font-medium">{booking.passengers.length}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                  Seats
                </dt>
                <dd className="mt-0.5 font-medium">{booking.seatIds.join(", ")}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                  Total paid
                </dt>
                <dd className="mt-0.5 font-medium text-brand">
                  {money(booking.amounts.total)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 overflow-hidden rounded-xl border border-ink/8">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-[#f5f8fd] text-[10px] uppercase tracking-[0.14em] text-ink/40">
                  <tr>
                    <th className="px-3 py-2 font-medium">Passenger</th>
                    <th className="px-3 py-2 font-medium">Seat</th>
                    <th className="px-3 py-2 font-medium">Meal</th>
                    <th className="px-3 py-2 font-medium">Passport</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.passengers.map((pax, index) => (
                    <tr key={pax.id} className="border-t border-ink/5">
                      <td className="px-3 py-2 font-medium">
                        {pax.firstName} {pax.lastName}
                      </td>
                      <td className="px-3 py-2">{booking.seatIds[index] ?? "—"}</td>
                      <td className="px-3 py-2 text-ink/55">{pax.meal}</td>
                      <td className="px-3 py-2 text-ink/55">
                        {pax.passport ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-wrap items-start justify-between gap-4 border-t border-ink/5 pt-5 text-[12px]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                  Payment
                </p>
                <p className="mt-1 text-ink/65">
                  {booking.payment.brand} ending {booking.payment.last4} ·{" "}
                  {booking.payment.status === "refunded" ? "Refunded" : "Paid"} ·{" "}
                  {booking.payment.reference}
                </p>
                <p className="mt-1 text-[11px] text-ink/40">
                  Secure gateway · card details are not stored.
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-[0.16em] text-ink/35">
                  Boarding time
                </p>
                <p className="mt-1 font-medium">
                  {addMinutes(booking.flight.depart, -40).clock} at gate{" "}
                  {booking.flight.gate}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#E8F6FD] px-4 py-3 text-[11.5px] leading-relaxed text-ink/60">
              {emailConfigured
                ? `A confirmation email is sent to ${booking.email}.`
                : `Email delivery is not configured, so no email was sent. Your ticket for ${booking.email} is on this page and in the PDF download.`}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href={`/api/ticket/${booking.pnr}`}
            className="btn btn-primary"
            download
          >
            Download e-ticket PDF
          </a>
          <Link href={`/ticket/${booking.pnr}`} className="btn btn-ghost">
            View printable ticket
          </Link>
          <Link
            href={`/check-in?pnr=${booking.pnr}&surname=${booking.surname}`}
            className="btn btn-ghost"
          >
            Online check-in
          </Link>
          <Link href="/manage" className="btn btn-ghost">
            Manage booking
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/8 bg-white px-5 py-4">
          <p className="text-[12px] text-ink/55">
            Need to change a seat, add a bag or cancel? The manage page applies
            the fare rules automatically.
          </p>
          <Link
            href={`/manage?pnr=${booking.pnr}&surname=${booking.surname}`}
            className="text-[12px] font-semibold text-brand hover:underline"
          >
            Open manage booking →
          </Link>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/"
            className="text-[12px] text-ink/45 underline decoration-ink/20 underline-offset-4 hover:text-brand"
          >
            Back to SkyLine Airways
          </Link>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
