import Link from "next/link";
import BookingApp from "@/components/BookingApp";

export const metadata = {
  title: "Walk the aircraft · SkyLine Airways",
  description:
    "The original SkyLine experience: a light, a 360° aircraft and a cabin you can walk through.",
};

export default function ExperiencePage() {
  return (
    <>
      <Link
        href="/"
        className="fixed left-3 top-3 z-50 rounded-full border border-ink/10 bg-white/85 px-3 py-1.5 text-[11px] font-medium text-ink/60 backdrop-blur transition hover:border-brand hover:text-brand"
      >
        ← SkyLine website
      </Link>
      <BookingApp />
    </>
  );
}
