import Image from "next/image";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import PromoCode from "@/components/site/PromoCode";
import { readDb } from "@/lib/server/db";
import { ROUTES, airport } from "@/lib/airports";
import { addDays, money, todayIso } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const db = await readDb();
  const promos = db.promos.filter((promo) => promo.active);

  const deals = ["DXB", "IST", "LHR", "MLE"].map((code) => {
    const route = ROUTES.filter((item) => item.to === code).sort(
      (a, b) => a.base - b.base,
    )[0];
    return { code, route, place: airport(code) };
  });

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#071B35] text-ivory">
        <div className="absolute inset-0 opacity-30">
          <Image
            src="/images/maldives.jpg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
          />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold">
            Offers and fares
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">
            A good fare is the start of a good trip.
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-ivory/65">
            These codes come from the live promotion table. Apply one at
            checkout and the discount is shown before payment.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {promos.map((promo, index) => (
            <div
              key={promo.code}
              className={`rounded-2xl p-6 ${
                index === 0
                  ? "bg-brand text-ivory"
                  : index === 1
                    ? "bg-[#f4ecdf] text-[#5d421c]"
                    : "bg-white text-ink ring-1 ring-ink/8"
              }`}
            >
              <p
                className={`text-[10px] uppercase tracking-[0.24em] ${
                  index === 0 ? "text-ivory/60" : "text-ink/45"
                }`}
              >
                {promo.type === "percent"
                  ? `${promo.value}% discount`
                  : `${money(promo.value)} discount`}
              </p>
              <p className="mt-2 font-display text-2xl leading-tight">{promo.label}</p>
              <p
                className={`mt-2 min-h-[36px] text-[12px] leading-relaxed ${
                  index === 0 ? "text-ivory/60" : "text-ink/55"
                }`}
              >
                {promo.note.replace(/\s*in this demo\.?$/i, ".")}
              </p>
              <p
                className={`mt-2 text-[10.5px] ${
                  index === 0 ? "text-ivory/50" : "text-ink/45"
                }`}
              >
                Minimum spend {money(promo.minSpend)}
              </p>
              <div className="mt-4">
                <PromoCode code={promo.code} />
              </div>
            </div>
          ))}
          {promos.length === 0 && (
            <p className="text-sm text-ink/50">
              No promotion is active right now. Check the standard fares below.
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-brand/70">
              Route deals
            </p>
            <h2 className="mt-1.5 font-display text-3xl">Lowest fares this month.</h2>
          </div>
          <Link href="/book" className="text-[12px] font-semibold text-brand hover:underline">
            Search dates →
          </Link>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {deals.map(({ code, route, place }) => (
            <div
              key={code}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/8 bg-white p-5"
            >
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-ink/35">
                  Karachi → {place?.city}
                </p>
                <p className="mt-1 font-display text-2xl">{code}</p>
                <p className="mt-1 text-[11.5px] text-ink/50">
                  {place?.name} · {route?.aircraft}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-[0.14em] text-ink/35">
                  One way from
                </p>
                <p className="font-display text-3xl text-brand">
                  {money(route?.base ?? 0)}
                </p>
                <Link
                  href={`/book?from=KHI&to=${code}&date=${addDays(todayIso(), 12)}&cabin=economy&pax=1`}
                  className="mt-2 inline-block text-[11.5px] font-semibold text-brand hover:underline"
                >
                  View flights →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 rounded-2xl border border-ink/8 bg-white p-6 sm:grid-cols-3">
          {[
            ["Fare rules", "Each fare card shows baggage, change fee and refund type before you pay."],
            ["Promise", "The price you see includes taxes and airport fees. No hidden step at payment."],
            ["Help", "Promo not working? Contact support with the code and the route."],
          ].map(([title, text]) => (
            <div key={title}>
              <p className="text-sm font-semibold">{title}</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink/55">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
