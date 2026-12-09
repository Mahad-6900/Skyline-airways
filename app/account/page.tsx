import { Suspense } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import AuthPanel from "@/components/account/AuthPanel";
import AccountDashboard from "@/components/account/AccountDashboard";
import { getCurrentUser, publicUser } from "@/lib/server/session";
import { bookingsForUser } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  const bookings = user ? await bookingsForUser(user.id) : [];

  if (!user) {
    return (
      <main>
        <Suspense fallback={<div className="min-h-screen bg-[#071B35]" />}>
          <AuthPanel />
        </Suspense>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      <Suspense
        fallback={
          <div className="mx-auto grid h-64 place-items-center text-sm text-ink/45">
            Loading your account…
          </div>
        }
      >
        <AccountDashboard
          user={publicUser(user)}
          bookings={bookings.map((booking) => ({
            pnr: booking.pnr,
            surname: booking.surname,
            status: booking.status,
            fareLabel: booking.fareLabel,
            seatIds: booking.seatIds,
            amounts: booking.amounts,
            flight: booking.flight,
            passengers: booking.passengers.map((pax) => ({
              id: pax.id,
              firstName: pax.firstName,
              lastName: pax.lastName,
            })),
          }))}
        />
      </Suspense>
      <SiteFooter />
    </main>
  );
}
