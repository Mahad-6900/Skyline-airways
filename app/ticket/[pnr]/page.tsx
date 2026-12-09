import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "@/components/site/PrintButton";
import { SkyLineMark } from "@/components/site/Logo";
import { findBookingByPnr } from "@/lib/server/db";
import { airport } from "@/lib/airports";
import { money, prettyDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TicketPage({
  params,
}: {
  params: Promise<{ pnr: string }>;
}) {
  const { pnr } = await params;
  const booking = await findBookingByPnr(pnr);
  if (!booking) notFound();

  const from = airport(booking.flight.from);
  const to = airport(booking.flight.to);

  return (
    <main className="min-h-screen bg-[#E8F4FB] py-8">
      <div className="mx-auto max-w-3xl px-4">
        <div className="no-print mb-4 flex items-center justify-between gap-3">
          <Link href={`/confirmation/${booking.pnr}`} className="text-[12px] text-ink/50 hover:text-brand">
            ← Back to booking
          </Link>
          <div className="flex gap-2">
            <a href={`/api/ticket/${booking.pnr}`} className="btn btn-ghost py-2 text-[12px]" download>
              Download PDF
            </a>
            <PrintButton label="Print / Save as PDF" className="btn btn-primary py-2 text-[12px]" />
          </div>
        </div>

        <article className="print-sheet overflow-hidden rounded-2xl border border-ink/10 bg-white p-7 shadow-xl shadow-ink/10">
          <header className="flex items-start justify-between gap-4 border-b border-ink/10 pb-5">
            <div className="flex items-center gap-3">
              <SkyLineMark size={38} />
              <div>
                <p className="font-display text-xl tracking-[0.08em]">
                  SKYLINE
                </p>
                <p className="text-[9px] uppercase tracking-[0.34em] text-ink/40">
                  Airways · electronic ticket
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.2em] text-ink/40">
                Booking reference
              </p>
              <p className="font-mono text-xl tracking-[0.14em]">{booking.pnr}</p>
              <p className="text-[10px] uppercase tracking-[0.14em] text-brand">
                {booking.status}
              </p>
            </div>
          </header>

          <div className="grid gap-5 py-5 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <p className="font-display text-4xl leading-none">{booking.flight.from}</p>
              <p className="mt-1 text-[12px] text-ink/55">{from?.city}</p>
              <p className="text-[11px] text-ink/45">{from?.name}</p>
            </div>
            <div className="text-center text-[11px] text-ink/45">
              <p className="font-display text-lg text-brand">{booking.flight.code}</p>
              <p className="mt-1">{prettyDate(booking.flight.date)}</p>
              <p>{booking.flight.aircraft}</p>
            </div>
            <div className="sm:text-right">
              <p className="font-display text-4xl leading-none">{booking.flight.to}</p>
              <p className="mt-1 text-[12px] text-ink/55">{to?.city}</p>
              <p className="text-[11px] text-ink/45">{to?.name}</p>
            </div>
          </div>

          <div className="grid gap-3 rounded-xl bg-[#f5f8fd] p-4 text-[12px] sm:grid-cols-4">
            {[
              ["Departure", `${booking.flight.depart} · ${prettyDate(booking.flight.date)}`],
              ["Arrival", `${booking.flight.arrive}${booking.flight.arriveDayOffset ? " +1" : ""}`],
              ["Terminal / gate", `${booking.flight.terminal} · ${booking.flight.gate}`],
              ["Cabin", booking.fareLabel],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-[9px] uppercase tracking-[0.16em] text-ink/35">{label}</p>
                <p className="mt-1 font-medium">{value}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-6 text-[10px] uppercase tracking-[0.24em] text-ink/40">
            Passengers
          </h2>
          <table className="mt-2 w-full text-left text-[12.5px]">
            <thead className="border-b border-ink/10 text-[9px] uppercase tracking-[0.14em] text-ink/35">
              <tr>
                <th className="py-2 font-medium">Name</th>
                <th className="py-2 font-medium">Type</th>
                <th className="py-2 font-medium">Seat</th>
                <th className="py-2 font-medium">Meal</th>
                <th className="py-2 font-medium">Passport</th>
              </tr>
            </thead>
            <tbody>
              {booking.passengers.map((pax, index) => (
                <tr key={pax.id} className="border-b border-ink/5">
                  <td className="py-2 font-medium">
                    {pax.firstName} {pax.lastName}
                  </td>
                  <td className="py-2 text-ink/55">{pax.type}</td>
                  <td className="py-2">{booking.seatIds[index] ?? "—"}</td>
                  <td className="py-2 text-ink/55">{pax.meal}</td>
                  <td className="py-2 text-ink/55">{pax.passport ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="mt-6 text-[10px] uppercase tracking-[0.24em] text-ink/40">
            Fare and payment
          </h2>
          <div className="mt-2 space-y-1.5 text-[12.5px]">
            <div className="flex justify-between">
              <span className="text-ink/55">Fare × {booking.passengers.length}</span>
              <span>{money(booking.amounts.fare)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink/55">Taxes and airport fees</span>
              <span>{money(booking.amounts.taxes)}</span>
            </div>
            {booking.amounts.seats > 0 && (
              <div className="flex justify-between">
                <span className="text-ink/55">Seats</span>
                <span>{money(booking.amounts.seats)}</span>
              </div>
            )}
            {booking.services.map((service) => (
              <div key={service.key} className="flex justify-between">
                <span className="text-ink/55">
                  {service.label} × {service.qty}
                </span>
                <span>{money(service.price)}</span>
              </div>
            ))}
            {booking.amounts.discount > 0 && (
              <div className="flex justify-between text-brand">
                <span>Promo {booking.promo}</span>
                <span>−{money(booking.amounts.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-ink/10 pt-2 text-[14px] font-semibold">
              <span>Total paid</span>
              <span className="text-brand">{money(booking.amounts.total)}</span>
            </div>
          </div>

          <footer className="mt-6 border-t border-ink/10 pt-4 text-[10px] leading-relaxed text-ink/45">
            <p>
              Check-in opens 48 hours and closes 45 minutes before departure.
              Bring a valid passport. Baggage follows the fare rules of your
              cabin.
            </p>
            <p className="mt-1 text-[#7f5f22]">
              Electronic document · SkyLine Airways · issued by the airline.
            </p>
          </footer>
        </article>
      </div>
    </main>
  );
}
