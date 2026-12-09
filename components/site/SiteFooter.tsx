import Link from "next/link";
import Logo from "./Logo";

const COLUMNS = [
  {
    title: "Book and manage",
    links: [
      { href: "/book", label: "Book a flight" },
      { href: "/manage", label: "Manage booking" },
      { href: "/check-in", label: "Online check-in" },
      { href: "/status", label: "Flight status" },
      { href: "/account", label: "My account" },
    ],
  },
  {
    title: "Travel",
    links: [
      { href: "/destinations", label: "Destinations" },
      { href: "/offers", label: "Offers and fares" },
      { href: "/loyalty", label: "SkyMiles loyalty" },
      { href: "/experience", label: "Walk the aircraft" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/help", label: "Help centre" },
      { href: "/help#baggage", label: "Baggage policy" },
      { href: "/help#refunds", label: "Refunds and changes" },
      { href: "/help#contact", label: "Contact us" },
      { href: "/admin", label: "Staff sign in" },
    ],
  },
];

export default function SiteFooter() {
  const configuredFrom = process.env.EMAIL_FROM ?? "";
  const supportEmail =
    configuredFrom.match(/<([^>\s]+@[^>]+)>/)?.[1] ??
    (configuredFrom.includes("@") ? configuredFrom.trim() : "");

  return (
    <footer className="footer-shell text-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-ivory/55">
            SkyLine Airways connects Karachi, Lahore and Islamabad to sixteen
            destinations, with a walkable 360° cabin, live seat maps and a
            complete booking service.
          </p>
          <div className="mt-6 flex items-center gap-2 text-[11px] text-ivory/45">
            <span className="h-px w-6 bg-gold/70" />
            Karachi · Lahore · Islamabad
          </div>
          <div className="mt-4 space-y-1 text-[11.5px] leading-relaxed text-ivory/45">
            <p>Reservations +92 21 111 759 463 · 24 hours</p>
            {supportEmail ? (
              <p>{supportEmail}</p>
            ) : (
              <p>
                <Link href="/help#contact" className="hover:text-white">
                  Contact our support team
                </Link>
              </p>
            )}
          </div>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-gold/80">
              <span className="h-1 w-1 rounded-full bg-gold/70" />
              {column.title}
            </p>
            <ul className="mt-4 space-y-2.5 text-[13px] text-ivory/70">
              {column.links.map((link) => (
                <li key={`${column.title}-${link.label}`}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <span className="h-px w-0 bg-gold transition-all duration-200 group-hover:w-3" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-[11px] text-ivory/40 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} SkyLine Airways. All fares in USD.</p>
          <p className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-gold/70" />
              Secure checkout · USD fares
            </span>
            <a
              href="https://github.com/amvlab/aircraft-models"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-white/20 underline-offset-2 hover:text-white"
            >
              3D aircraft models by amvlab (CC BY 4.0)
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
