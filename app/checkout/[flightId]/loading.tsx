import SiteHeader from "@/components/site/SiteHeader";

export default function CheckoutLoading() {
  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="skeleton h-3 w-56" />
        <div className="skeleton mt-3 h-8 w-64" />
        <div className="mt-6 flex gap-2">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="skeleton h-8 w-28" />
          ))}
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="space-y-3">
            <div className="skeleton h-28" />
            <div className="skeleton h-64" />
          </div>
          <div className="skeleton h-96" />
        </div>
      </div>
    </main>
  );
}
