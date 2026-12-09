import SiteHeader from "@/components/site/SiteHeader";

export default function ResultsLoading() {
  return (
    <main className="min-h-screen bg-ivory">
      <SiteHeader />
      <div className="border-b border-ink/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="skeleton h-3 w-52" />
          <div className="skeleton mt-3 h-8 w-72" />
          <div className="mt-5 flex gap-2">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="skeleton h-8 w-20" />
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto mt-6 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <div className="skeleton h-80" />
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-ink/8 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <div className="skeleton h-4 w-40" />
                <div className="skeleton h-4 w-24" />
              </div>
              <div className="mt-5 grid gap-6 sm:grid-cols-[1fr_180px]">
                <div>
                  <div className="skeleton h-8 w-48" />
                  <div className="skeleton mt-3 h-3 w-64" />
                </div>
                <div className="skeleton h-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
