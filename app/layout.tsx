import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SkyLine Airways — Step into the sky",
    template: "%s · SkyLine Airways",
  },
  description:
    "Book flights from Karachi, Lahore and Islamabad. Walk the aircraft in 360°, open the cabin and take a real seat number with you.",
  applicationName: "SkyLine Airways",
  keywords: [
    "airline",
    "flight booking",
    "Karachi",
    "Dubai",
    "Istanbul",
    "London",
    "seat selection",
  ],
};

export const viewport: Viewport = {
  themeColor: "#071B35",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
