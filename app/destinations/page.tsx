import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import DestinationExplorer from "@/components/destinations/DestinationExplorer";
import { DESTINATIONS, ROUTES } from "@/lib/airports";

export const metadata = {
  title: "Destinations · SkyLine Airways",
  description:
    "City guides, airport notes and fares for the SkyLine network from Pakistan.",
};

export default function DestinationsPage() {
  const places = DESTINATIONS.map((place) => {
    const route = ROUTES.filter((item) => item.to === place.code).sort(
      (a, b) => a.base - b.base,
    )[0];
    return {
      code: place.code,
      city: place.city,
      country: place.country,
      name: place.name,
      about: place.about,
      image: place.image,
      price: route?.base ?? 320,
      depart: route?.depart ?? "10:00",
    };
  });

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />

      <section className="border-b border-ink/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <p className="text-[11px] uppercase tracking-[0.28em] text-brand/70">
            Destinations
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h1 className="max-w-3xl font-display text-4xl leading-tight sm:text-5xl">
              Six cities, one short flight away.
            </h1>
            <p className="max-w-sm text-[13px] leading-relaxed text-ink/55">
              Airport notes, the best months to travel and the lowest fare from
              Pakistan. Every card opens a live search.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <DestinationExplorer places={places} />
      </div>

      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="grid gap-4 rounded-[24px] bg-[#071B35] p-6 text-ivory sm:p-9 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <p className="text-[11px] uppercase tracking-[0.24em] text-gold">
              Before you go
            </p>
            <h2 className="mt-2 font-display text-3xl leading-tight">
              Travel notes that save time.
            </h2>
            <p className="mt-3 text-[12.5px] leading-relaxed text-ivory/60">
              Short, practical guidance from our airport team. Rules can change,
              so check the official source before you fly.
            </p>
          </div>
          {[
            {
              title: "Visa and entry",
              text: "Check the visa rule for your passport at least two weeks before travel. Keep a printed hotel address for the arrival desk.",
            },
            {
              title: "Best months",
              text: "Dubai and Doha are best from November to March. Istanbul and Baku are pleasant in spring and early autumn.",
            },
            {
              title: "Airport transfer",
              text: "Metro lines serve Dubai, Istanbul and London airports. Book a transfer for late arrivals with family.",
            },
          ].map((guide) => (
            <div key={guide.title} className="rounded-xl border border-white/10 p-4">
              <p className="text-sm font-semibold">{guide.title}</p>
              <p className="mt-2 text-[12px] leading-relaxed text-ivory/55">
                {guide.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/8 bg-white px-5 py-4">
          <p className="text-[13px] text-ink/60">
            Not sure where to go? SkyLine AI can compare routes, fares and seats.
          </p>
          <Link href="/book" className="btn btn-primary py-2 text-[12px]">
            Search all flights
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
