import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const TIERS = [
  {
    name: "Silver",
    points: "0 – 999",
    tone: "bg-[#eef2f8] text-ink",
    perks: ["1 point per $10 spent", "Priority seat alerts", "Member fare emails"],
  },
  {
    name: "Gold",
    points: "1,000 – 4,999",
    tone: "bg-[#f4ecdf] text-[#5d421c]",
    perks: [
      "Everything in Silver",
      "Extra 10 kg baggage",
      "Free seat selection",
      "Priority boarding",
    ],
  },
  {
    name: "Platinum",
    points: "5,000+",
    tone: "bg-[#071B35] text-ivory",
    perks: [
      "Everything in Gold",
      "Lounge access for two",
      "Free changes on economy",
      "Dedicated support line",
    ],
  },
];

export default async function LoyaltyPage() {
  const user = await getCurrentUser();

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />

      <section className="border-b border-ink/8 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-brand/70">
              SkyMiles
            </p>
            <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
              Every trip adds up.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink/60">
              Earn SkyMiles on every booking. Points count towards Silver, Gold
              and Platinum, and higher tiers unlock bags, seats and lounge
              access without a fee.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/account?mode=register" className="btn btn-primary">
                Join SkyMiles
              </Link>
              <Link href="/account" className="btn btn-ghost">
                Sign in to see points
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#0B2D50] to-[#071B35] p-6 text-ivory">
            <p className="text-[10px] uppercase tracking-[0.26em] text-ivory/50">
              Your balance
            </p>
            <p className="mt-2 font-display text-5xl">
              {user ? user.points.toLocaleString() : "—"}
            </p>
            <p className="mt-2 text-[12px] text-ivory/60">
              {user
                ? `Member ${user.name} · ${user.email}`
                : "Sign in to see your balance and tier."}
            </p>
            <div className="mt-6 border-t border-white/15 pt-4 text-[11px] leading-relaxed text-ivory/55">
              Points are credited after each booking. One point per $10 of the
              total paid. Points do not expire.
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="font-display text-3xl">Tiers and benefits</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {TIERS.map((tier) => (
            <div key={tier.name} className={`rounded-2xl p-6 ${tier.tone}`}>
              <p className="text-[10px] uppercase tracking-[0.24em] opacity-60">
                {tier.points} points
              </p>
              <p className="mt-2 font-display text-3xl">{tier.name}</p>
              <ul className="mt-4 space-y-2 text-[12.5px]">
                {tier.perks.map((perk) => (
                  <li key={perk} className="flex gap-2">
                    <span className="opacity-60">✓</span>
                    {perk}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ["Earn", "One point per $10 paid. Points post when the booking is confirmed."],
            ["Use", "Points apply as a fare discount at the booking desk."],
            ["Family", "Saved passengers in your account can fly on your booking in a few taps."],
          ].map(([title, text]) => (
            <div key={title} className="rounded-2xl border border-ink/8 bg-white p-5">
              <p className="text-sm font-semibold">{title}</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink/55">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-[#E8F6FD] p-6">
          <p className="text-sm font-semibold">Terms in plain words</p>
          <p className="mt-2 max-w-3xl text-[12px] leading-relaxed text-ink/60">
            SkyMiles points are stored with your account, cannot be transferred
            and have no cash value. Tier benefits are shown for information and
            are not enforced by the booking engine.
          </p>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
