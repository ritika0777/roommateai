import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { CookieBanner } from "@/components/layout/CookieBanner";
import { StickyMobileCTA } from "@/components/layout/StickyMobileCTA";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "RoomMate AI — Direct Room Rentals Without Brokers",
    template: "%s | RoomMate AI",
  },
  description:
    "Connect directly with room owners, review AI-assisted room walkthrough reports, and manage digital rental agreements securely.",
  openGraph: {
    type: "website",
    siteName: "RoomMate AI",
    title: "RoomMate AI — Direct Room Rentals Without Brokers",
    description: "Zero-brokerage room rentals with transparent AI room reports.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "RoomMate AI" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-50 pb-16 text-slate-900 antialiased md:pb-0`}>
        {children}
        <Suspense fallback={null}>
          <StickyMobileCTA />
        </Suspense>
        <CookieBanner />
        <Analytics />
      </body>
    </html>
  );
}