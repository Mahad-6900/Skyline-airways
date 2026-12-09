import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import SupportForm from "@/components/help/SupportForm";

export const metadata = {
  title: "Help centre · SkyLine Airways",
  description: "Baggage, refunds, check-in and support for SkyLine Airways.",
};

const FAQS = [
  {
    q: "How much baggage can I take?",
    a: "Economy includes one 7 kg cabin bag and one 23 kg checked bag. Premium Economy gets two 23 kg checked bags. Business and First get two or three 32 kg bags. Extra bags cost $45 each and can be added from Manage Booking.",
  },
  {
    q: "Can I cancel and get my money back?",
    a: "Business and First are fully refundable. Premium Economy refunds the fare minus a $35 fee. Economy is non-refundable but taxes can be claimed under the fare rules. Cancellation closes 2 hours before departure.",
  },
  {
    q: "When does check-in open?",
    a: "Online check-in opens 48 hours before departure and closes 45 minutes before. After check-in the seat is locked and a boarding pass with a QR code is issued.",
  },
  {
    q: "How do I change my seat?",
    a: "Open Manage Booking with your reference and surname. Choose Change seat, pick a passenger and tap any free seat in your cabin. A price difference is added to the booking.",
  },
  {
    q: "Can I travel with a pet or a wheelchair?",
    a: "Assistance can be requested in the passenger form. Add the details in Special assistance and contact support at least 48 hours before departure so the airport team can prepare.",
  },
  {
    q: "Is this a real airline?",
    a: "Payments run on a secure test gateway in this environment, so no real charge is made and no ticket is issued.",
  },
];

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />

      <section className="border-b border-ink/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <p className="text-[11px] uppercase tracking-[0.28em] text-brand/70">
            Help centre
          </p>
          <h1 className="mt-2 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">
            Clear answers, before you fly.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/55">
            Baggage, refunds, check-in and special assistance. If something is
            still unclear, send a message and track the request.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-[11.5px]">
            {[
              ["#baggage", "Baggage"],
              ["#refunds", "Refunds and changes"],
              ["#checkin", "Check-in"],
              ["#contact", "Contact support"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-full border border-ink/10 bg-[#f5f8fd] px-3 py-1.5 text-ink/60 hover:border-brand hover:text-brand"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section>
          <h2 className="font-display text-2xl">Frequent questions</h2>
          <div className="mt-4 space-y-2">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-xl border border-ink/8 bg-white px-4 py-3"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-medium">
                  {faq.q}
                  <span className="text-brand transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-[12.5px] leading-relaxed text-ink/60">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>

          <h2 id="baggage" className="mt-8 font-display text-2xl">
            Baggage allowance
          </h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-ink/8 bg-white">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#f5f8fd] text-[9.5px] uppercase tracking-[0.14em] text-ink/40">
                <tr>
                  <th className="px-3 py-2 font-medium">Cabin</th>
                  <th className="px-3 py-2 font-medium">Checked</th>
                  <th className="px-3 py-2 font-medium">Cabin bag</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Economy", "1 × 23 kg", "1 × 7 kg"],
                  ["Premium Economy", "2 × 23 kg", "1 × 10 kg"],
                  ["Business", "2 × 32 kg", "2 × 10 kg"],
                  ["First", "3 × 32 kg", "2 × 12 kg"],
                ].map((row) => (
                  <tr key={row[0]} className="border-t border-ink/5">
                    <td className="px-3 py-2 font-medium">{row[0]}</td>
                    <td className="px-3 py-2 text-ink/60">{row[1]}</td>
                    <td className="px-3 py-2 text-ink/60">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 id="refunds" className="mt-8 font-display text-2xl">
            Refunds and changes
          </h2>
          <div className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-ink/60">
            <p>
              <span className="font-medium text-ink/80">Changes:</span> free on
              Business and First, $35 on Premium Economy and $60 on Economy, up
              to 2 hours before departure. A fare difference may apply.
            </p>
            <p>
              <span className="font-medium text-ink/80">Refunds:</span> the
              amount is returned to the original card. Refunds show on the
              booking record with the fee already deducted.
            </p>
            <p>
              <span className="font-medium text-ink/80">Disruption:</span> if
              SkyLine cancels a flight, rebooking is free and a full refund is
              offered.
            </p>
          </div>

          <h2 id="checkin" className="mt-8 font-display text-2xl">
            Check-in and boarding
          </h2>
          <div className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-ink/60">
            <p>
              Online check-in opens 48 hours before departure and closes 45
              minutes before. Bring the QR boarding pass and a valid passport.
            </p>
            <p>
              Boarding starts 40 minutes before departure. The gate closes 20
              minutes before. Arrive at the airport at least 2 hours early for
              international flights.
            </p>
          </div>
        </section>

        <section id="contact">
          <h2 className="font-display text-2xl">Contact support</h2>
          <p className="mt-1 text-[12.5px] text-ink/55">
            A real reference is created and stored. You can check its status
            with the reference and email.
          </p>
          <div className="mt-4">
            <SupportForm />
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
