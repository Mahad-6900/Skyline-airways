import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import FlightStatus from "@/components/status/FlightStatus";

export const dynamic = "force-dynamic";

export default function StatusPage() {
  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      <FlightStatus />
      <SiteFooter />
    </main>
  );
}
