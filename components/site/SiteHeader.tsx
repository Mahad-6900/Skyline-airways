"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";

const LINKS = [
  { href: "/book", label: "Book flights" },
  { href: "/manage", label: "Manage booking" },
  { href: "/check-in", label: "Check-in" },
  { href: "/status", label: "Flight status" },
  { href: "/destinations", label: "Destinations" },
  { href: "/offers", label: "Offers" },
  { href: "/help", label: "Help" },
];

export default function SiteHeader({ light = false }: { light?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState<string | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then((data: { user?: { name?: string } | null }) => {
        if (!alive) return;
        setMember(data.user?.name?.split(" ")[0] ?? null);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [pathname]);

  return (
    <header className="relative z-40">
      <div
        className={`hidden border-b md:block ${
          light
            ? "border-white/10 bg-[#071B35]/70 text-ivory/80"
            : "border-ink/5 bg-[#E8F4FB] text-ink/55"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-1.5 text-[11px]">
          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            24/7 reservations · +92 21 111 759 463
          </p>
          <div className="flex items-center gap-5">
            <Link href="/loyalty" className="hover:underline">
              SkyMiles loyalty
            </Link>
            <Link href="/help" className="hover:underline">
              Baggage and travel updates
            </Link>
            <Link href="/admin" className="hover:underline">
              Staff desk
            </Link>
          </div>
        </div>
      </div>

      <div
        className={`${
          light
            ? "absolute inset-x-0 top-0 border-transparent bg-transparent md:top-[29px]"
            : "border-b border-ink/5 bg-ivory/90 backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Logo light={light} />

          <nav className="hidden items-center gap-6 text-[12.5px] lg:flex">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                data-active={pathname.startsWith(link.href)}
                className={`nav-link ${light ? "nav-link-light" : ""}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/account"
              className={`hidden items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-medium transition sm:flex ${
                light
                  ? "border-white/30 text-ivory hover:border-white/70"
                  : "border-ink/12 text-ink/70 hover:border-brand hover:text-brand"
              }`}
            >
              <span aria-hidden>◍</span>
              {member ?? "Sign in"}
            </Link>
            <Link
              href="/book"
              className={`btn hidden px-4 py-2 text-[12px] sm:inline-flex ${
                light ? "bg-ivory text-ink hover:bg-white" : "btn-primary"
              }`}
            >
              Book a flight
            </Link>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className={`grid h-9 w-9 place-items-center rounded-lg border lg:hidden ${
                light
                  ? "border-white/25 text-ivory"
                  : "border-ink/12 text-ink/70"
              }`}
              aria-label="Open menu"
              aria-expanded={open}
            >
              <span className="text-base leading-none">{open ? "✕" : "☰"}</span>
            </button>
          </div>
        </div>

        {open && (
          <div
            className={`mx-3 mb-3 rounded-2xl border p-2 shadow-xl lg:hidden ${
              light
                ? "border-white/15 bg-[#071B35]/95 text-ivory backdrop-blur"
                : "border-ink/8 bg-white text-ink"
            }`}
          >
            <nav className="grid gap-0.5">
              {LINKS.concat([{ href: "/loyalty", label: "Loyalty programme" }]).map(
                (link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-xl px-3 py-2.5 text-sm ${
                      light
                        ? pathname.startsWith(link.href)
                          ? "bg-white/10 font-semibold text-white"
                          : "text-ivory/80"
                        : pathname.startsWith(link.href)
                          ? "bg-brand/10 font-semibold text-brand"
                          : "text-ink/70"
                    }`}
                  >
                    {link.label}
                  </Link>
                ),
              )}
              <Link
                href="/account"
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  light ? "text-[#7FE7FF]" : "text-brand"
                }`}
              >
                My account
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
