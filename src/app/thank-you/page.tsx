import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Thank You",
  description: "Your submission on RoomMate AI was received.",
};

export default function ThankYouPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <CheckCircle2 className="h-12 w-12 text-emerald-600" />
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Thank you!</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Your submission has been saved successfully. You can track updates anytime from your dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/rooms"><Button>Browse Rooms</Button></Link>
        <Link href="/"><Button variant="outline">Back to Home</Button></Link>
      </div>
    </main>
  );
}