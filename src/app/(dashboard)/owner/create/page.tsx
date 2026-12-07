import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { RoomVideoScannerForm } from "@/components/scanner/RoomVideoScannerForm";

export const metadata: Metadata = {
  title: "Scan & List a Room",
  description: "Upload a room walkthrough video and publish an AI-assisted listing.",
};

async function CreateRoomContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/owner/create");
  }

  if (user.user_metadata?.role === "tenant") {
    redirect("/tenant");
  }

  const userName = (user.user_metadata?.full_name as string | undefined) ?? user.email;

  return (
    <DashboardShell role="owner" userName={userName}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">List a New Room</h1>
        <p className="mt-1 text-sm text-slate-600">
          Scan a quick walkthrough video with Gemini AI and publish directly to tenants.
        </p>
      </div>
      <RoomVideoScannerForm ownerId={user.id} />
    </DashboardShell>
  );
}

export default function OwnerCreateRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl animate-pulse space-y-4 p-8">
          <div className="h-8 w-56 rounded-lg bg-slate-200" />
          <div className="h-72 rounded-xl bg-slate-200" />
        </div>
      }
    >
      <CreateRoomContent />
    </Suspense>
  );
}
