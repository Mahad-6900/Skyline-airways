import Image from "next/image";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import FlightSearchPanel from "@/components/site/FlightSearchPanel";
import ExperienceTeaser from "@/components/site/ExperienceTeaser";
import PromoCode from "@/components/site/PromoCode";
import { DESTINATIONS } from "@/lib/airports";
import { readDb } from "@/lib/server/db";
import { addDays, todayIso } from "@/lib/format";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    title: "Walk the cabin first",
    text: "Turn the aircraft in 360°, step inside and see the real seat numbers before you book.",
    icon: "plane",
  },
  {
    title: "Live seat inventory",
    text: "A seat taken by another guest shows as taken for everyone. No double bookings.",
    icon: "seat",
  },
  {
    title: "Clear fares",
    text: "Baggage, change fees and refund rules are shown in full before payment.",
    icon: "tag",
  },
  {
    title: "SkyMiles on every trip",
    text: "Earn points on each booking and keep every passenger detail in one account.",
    icon: "star",
  },
];

const SHORTCUTS = [
  {
    href: "/manage",
    title: "Manage booking",
    text: "Change a seat, add a bag or cancel with the fare rules applied.",
  },
  {
    href: "/check-in",
    title: "Online check-in",
    text: "Open 48 hours before departure. Get your boarding pass with a QR code.",
  },
  {
    href: "/status",
    title: "Flight status",
    text: "Check gate, terminal, delay and arrival for any SkyLine flight number.",
  },
];

export default async function HomePage() {
  const db = await readDb();
  const promos = db.promos.filter((item) => item.active).slice(0, 3);
  const featured = DESTINATIONS.slice(0, 4);

  return (
    <main className="home">
      <div className="relative bg-[#071B35]">
        <SiteHeader light />

        <section className="hero-photo hero-grain relative overflow-hidden pb-28 pt-32 sm:pt-36">
          <div
            className="pointer-events-none absolute -right-24 top-10 h-[420px] w-[420px] rounded-full opacity-40 blur-2xl"
            style={{
              background:
                "radial-gradient(circle, rgba(255,232,188,0.85) 0%, rgba(192,138,74,0.35) 40%, rgba(7,29,27,0) 72%)",
            }}
            aria-hidden
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-xl text-ivory">
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.34em] text-ivory/60">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                SkyLine Airways · since 1998
              </p>
              <h1 className="mt-5 font-display text-[42px] leading-[1.05] sm:text-6xl">
                The world,
                <span className="block italic text-[#EAD9B4]">
                  a little closer.
                </span>
              </h1>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-ivory/70 sm:text-[15px]">
                Fly from Karachi, Lahore and Islamabad to sixteen cities.
                Choose your aircraft, walk the cabin and take a real seat
                number with you.
              </p>
              <div className="mt-7 flex flex-wrap gap-4 text-[12px] text-ivory/70">
                <span className="flex items-center gap-1.5">
                  <span className="text-gold">✓</span> Live seat map
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-gold">✓</span> 3 aircraft types
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-gold">✓</span> Instant e-ticket
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="relative z-20 mx-auto -mt-20 max-w-7xl px-4 sm:px-6">
        <FlightSearchPanel />
      </div>

      <section className="mx-auto mt-10 grid max-w-7xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {[
          ["16", "published routes"],
          ["3", "aircraft types"],
          ["48h", "check-in window"],
          ["24/7", "guest support"],
        ].map(([value, label]) => (
          <div
            key={label}
            className="rounded-2xl border border-ink/8 bg-white/70 px-5 py-4"
          >
            <p className="font-display text-2xl text-brand">{value}</p>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-ink/45">
              {label}
            </p>
          </div>
        ))}
      </section>

      {/* Original concept: walk the aircraft, open the cabin, pick a real seat. */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-[32px] bg-[#071B35] px-4 py-10 text-ivory sm:px-8 lg:px-10 lg:py-12">
          <div className="grid items-center gap-8 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-gold">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
                The SkyLine experience
              </p>
              <h2 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">
                Step into the sky.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/65">
                Our original idea, kept in full. A light opens, the aircraft
                turns under a moving sky, and one click takes you inside the
                cabin to choose a real seat number.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/experience" className="btn bg-[#EAD9B4] text-ink hover:bg-white">
                  Walk the aircraft
                  <span aria-hidden>→</span>
                </Link>
                <Link
                  href="/book"
                  className="btn border border-white/20 text-ivory hover:border-white/50"
                >
                  Book a seat
                </Link>
              </div>
              <dl className="mt-8 grid grid-cols-2 gap-4 text-[11px] text-ivory/55">
                <div>
                  <dt className="uppercase tracking-[0.18em] text-ivory/35">
                    Aircraft
                  </dt>
                  <dd className="mt-1 text-ivory/80">A350-900 · A320neo · 787-9</dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.18em] text-ivory/35">
                    View
                  </dt>
                  <dd className="mt-1 text-ivory/80">360° with live seats</dd>
                </div>
              </dl>
            </div>
            <ExperienceTeaser />
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-brand/70">
              Current offers
            </p>
            <h2 className="mt-2 font-display text-3xl">A better fare, this week.</h2>
          </div>
          <Link href="/offers" className="text-[12px] font-semibold text-brand hover:underline">
            All offers →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {promos.map((promo, index) => (
            <div
              key={promo.code}
              className={`flex flex-col justify-between rounded-2xl p-6 ${
                index === 0
                  ? "bg-brand text-ivory"
                  : index === 1
                    ? "bg-[#f4ecdf] text-[#5d421c]"
                    : "bg-white text-ink ring-1 ring-ink/8"
              }`}
            >
              <div>
                <p
                  className={`text-[10px] uppercase tracking-[0.24em] ${
                    index === 0 ? "text-ivory/60" : "text-current/60"
                  }`}
                >
                  {promo.type === "percent"
                    ? `${promo.value}% off fares`
                    : `$${promo.value} off`}
                </p>
                <p className="mt-2 font-display text-2xl leading-tight">
                  {promo.label}
                </p>
                <p
                  className={`mt-2 text-[12px] leading-relaxed ${
                    index === 0 ? "text-ivory/60" : "text-ink/55"
                  }`}
                >
                  {promo.note}
                </p>
              </div>
              <div className="mt-5">
                <PromoCode code={promo.code} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-brand/70">
              Popular destinations
            </p>
            <h2 className="mt-2 font-display text-3xl">Where our guests go.</h2>
          </div>
          <Link
            href="/destinations"
            className="text-[12px] font-semibold text-brand hover:underline"
          >
            Explore all destinations →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((place) => (
            <Link
              key={place.code}
              href={`/book?from=KHI&to=${place.code}&date=${addDays(todayIso(), 10)}&cabin=economy&pax=1`}
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl"
            >
              <Image
                src={place.image!}
                alt={`${place.city} travel view`}
                fill
                sizes="(max-width: 640px) 100vw, 25vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-[#071B35]/90 via-[#071B35]/20 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-5 text-ivory">
                <span className="block text-[10px] uppercase tracking-[0.24em] text-ivory/60">
                  {place.country}
                </span>
                <span className="mt-1 flex items-end justify-between">
                  <span className="font-display text-2xl">{place.city}</span>
                  <span className="rounded-full border border-white/30 px-2 py-0.5 text-[10px]">
                    {place.code}
                  </span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="grid overflow-hidden rounded-[28px] border border-ink/8 bg-white lg:grid-cols-2">
          <div className="relative min-h-[280px]">
            <Image
              src="/images/cabin.jpg"
              alt="Business class cabin with wide seats and warm light"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10">
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold">
              On board
            </p>
            <h2 className="mt-3 font-display text-3xl leading-tight">
              A quiet cabin, a wider seat, a longer sleep.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/60">
              Business and First guests get a lie-flat seat, lounge access and a
              chef menu. Premium Economy adds space and priority boarding
              without the full fare jump.
            </p>
            <ul className="mt-5 space-y-2 text-[13px] text-ink/70">
              {[
                "Lie-flat or wide recliner seats",
                "Three-course meal service",
                "Priority boarding and bags first",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-brand/10 text-[9px] text-brand">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/book" className="btn btn-primary">
                Compare fares
              </Link>
              <Link href="/loyalty" className="btn btn-ghost">
                SkyMiles benefits
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <h2 className="font-display text-3xl">Why book with SkyLine</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-ink/8 bg-white/70 p-5"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/8 text-brand">
                {feature.icon === "plane"
                  ? "✈"
                  : feature.icon === "seat"
                    ? "▤"
                    : feature.icon === "tag"
                      ? "◇"
                      : "✦"}
              </span>
              <p className="mt-3 text-sm font-semibold">{feature.title}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink/55">
                {feature.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {SHORTCUTS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="lift group rounded-2xl border border-ink/8 bg-white p-6"
            >
              <p className="flex items-center justify-between text-sm font-semibold">
                {item.title}
                <span className="text-brand transition group-hover:translate-x-1">
                  →
                </span>
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink/55">
                {item.text}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="rounded-[28px] bg-[#E8F6FD] px-6 py-10 sm:px-10">
          <div className="grid items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#7f5f22]">
                Travel support
              </p>
              <h2 className="mt-2 font-display text-3xl">
                Questions before you fly?
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/60">
                Baggage limits, refund rules, special assistance and visa notes
                are in the help centre. Our team answers every request.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/help" className="btn btn-dark">
                Visit help centre
              </Link>
              <Link href="/help#contact" className="btn btn-ghost">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-16">
        <SiteFooter />
      </div>
    </main>
  );
}
