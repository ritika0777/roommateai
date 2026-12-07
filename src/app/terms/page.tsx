import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms and conditions for using the RoomMate AI platform.",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto max-w-3xl flex-1 space-y-4 px-4 py-12 text-sm text-slate-700 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">Terms of Service</h1>
        <p>
          RoomMate AI is a technology platform connecting room owners and tenants directly.
          We are not a real estate broker or party to any rental contract.
        </p>
        <p>
          AI-generated room reports are based solely on uploaded video frames and require owner
          verification. RoomMate AI does not guarantee appliance functionality, utility reliability,
          or room dimensions.
        </p>
      </main>
      <Footer />
    </div>
  );
}