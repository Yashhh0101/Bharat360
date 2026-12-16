import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/montserrat/index.css";
import "./globals.css";
import "./hero.css";
import "./explore.css";
import "./travel.css";
import { Shell } from "@/components/Shared";
import { baseUrl } from "@/lib/catalog";
import type { Metadata } from "next";
export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Bharat360 – Explore India in 3D | Travel Planner & Destinations",
    template: "%s | Bharat360",
  },
  description:
    "Explore India with interactive 3D landmarks, state and district maps, local recommendations and a personal itinerary planner.",
  openGraph: { images: ["/images/taj-mahal.webp"] },
  twitter: { card: "summary_large_image" },
};
export const dynamic = "force-dynamic";
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
