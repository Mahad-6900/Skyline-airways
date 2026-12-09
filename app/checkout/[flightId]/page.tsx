import { notFound } from "next/navigation";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CheckoutFlow from "@/components/checkout/CheckoutFlow";
import { findFlightById, type FareClass } from "@/lib/schedule";
import { getCurrentUser, publicUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const CABINS: FareClass[] = ["economy", "premium", "business", "first"];

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ flightId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { flightId } = await params;
  const query = await searchParams;
  const flight = findFlightById(decodeURIComponent(flightId));
  if (!flight) notFound();

  const cabinValue = Array.isArray(query.cabin) ? query.cabin[0] : query.cabin;
  const cabin = CABINS.includes(cabinValue as FareClass)
    ? (cabinValue as FareClass)
    : "economy";
  const paxValue = Array.isArray(query.pax) ? query.pax[0] : query.pax;
  const pax = Math.min(4, Math.max(1, Number(paxValue ?? 1) || 1));

  const user = await getCurrentUser();

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      <CheckoutFlow
        flight={flight}
        initialCabin={cabin}
        initialPax={pax}
        user={user ? publicUser(user) : null}
      />
      <SiteFooter />
    </main>
  );
}
