import { Suspense } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CheckInFlow from "@/components/checkin/CheckInFlow";

export const dynamic = "force-dynamic";

export default function CheckInPage() {
  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      <Suspense
        fallback={
          <div className="mx-auto grid h-64 max-w-3xl place-items-center text-sm text-ink/45">
            Loading check-in…
          </div>
        }
      >
        <CheckInFlow />
      </Suspense>
      <SiteFooter />
    </main>
  );
}
