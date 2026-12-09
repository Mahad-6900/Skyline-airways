import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import AdminLogin from "@/components/admin/AdminLogin";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      {isAdmin ? <AdminDashboard /> : <AdminLogin />}
      <SiteFooter />
    </main>
  );
}
