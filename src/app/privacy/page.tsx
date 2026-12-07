import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How RoomMate AI collects, uses, and protects your personal data.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto max-w-3xl flex-1 space-y-4 px-4 py-12 text-sm text-slate-700 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
        <p><strong>Effective Date:</strong> December 2026</p>
        <p>
          RoomMate AI collects only the information required to operate the rental marketplace:
          account details, listing photos/videos, chat messages, and rental agreement records.
        </p>
        <p>
          Rental agreement PDFs are stored in private cloud storage and accessed only via temporary
          signed URLs by the participating owner and tenant. We do not sell your personal data.
        </p>
      </main>
      <Footer />
    </div>
  );
}