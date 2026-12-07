import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, CheckCircle2, PlusCircle, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { OwnerRoomActions } from "@/components/listings/OwnerRoomActions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import {
  FURNISHING_LABELS,
  ROOM_TYPE_LABELS,
  formatINR,
  type Listing,
} from "@/types/room";

export const metadata: Metadata = {
  title: "Owner Dashboard",
  description: "Manage your room listings, AI walkthrough reports, and tenant inquiries.",
};

async function OwnerDashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/owner");
  }

  if (user.user_metadata?.role === "tenant") {
    redirect("/tenant");
  }

  const { data: listingsData, error } = await supabase
    .from("listings")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const listings = (listingsData ?? []) as Listing[];
  const availableCount = listings.filter((r) => r.status === "active").length;
  const aiVerifiedCount = listings.filter(
    (r) => r.ai_scan_verified || r.ai_scan_report !== null
  ).length;
  const userName = (user.user_metadata?.full_name as string | undefined) ?? user.email;

  return (
    <DashboardShell role="owner" userName={userName}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Owner Dashboard</h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage your zero-brokerage listings and AI room walkthrough reports.
            </p>
          </div>
          <Link href="/owner/create">
            <Button>
              <PlusCircle className="h-4 w-4" />
              Scan & List New Room
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Total Listings</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{listings.length}</p>
              </div>
              <Building2 className="h-8 w-8 text-indigo-600/80" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Available Now</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{availableCount}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-emerald-600/80" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">AI-Scanned Rooms</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{aiVerifiedCount}</p>
              </div>
              <Sparkles className="h-8 w-8 text-indigo-600/80" />
            </CardContent>
          </Card>
        </div>

        {error && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4 text-sm text-amber-800">
              Could not load your listings from Supabase ({error.message}). Verify that the{" "}
              <code>listings</code> table and RLS policies are set up.
            </CardContent>
          </Card>
        )}

        {!error && listings.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <Sparkles className="mb-3 h-10 w-10 text-indigo-600" />
              <h2 className="text-lg font-semibold text-slate-900">No rooms listed yet</h2>
              <p className="mt-1 max-w-md text-sm text-slate-600">
                Record a quick 15-second walkthrough video and let Gemini AI draft your structured
                room listing in seconds.
              </p>
              <Link href="/owner/create" className="mt-5">
                <Button>
                  <PlusCircle className="h-4 w-4" />
                  Create Your First Listing
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {listings.map((listing) => (
              <Card key={listing.id}>
                <CardHeader className="flex flex-wrap items-start justify-between gap-4 pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/rooms/${listing.id}`}
                        className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {listing.title}
                      </Link>
                      <Badge variant={listing.status === "active" ? "verified" : "warning"}>
                        {listing.status === "active" ? "Available" : "Rented"}
                      </Badge>
                      {(listing.ai_scan_verified || listing.ai_scan_report) && (
                        <Badge variant="ai">
                          <Sparkles className="h-3 w-3" />
                          {listing.ai_scan_verified ? "AI Verified" : "AI Scanned"}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">
                      {listing.locality}, {listing.city} • {ROOM_TYPE_LABELS[listing.room_type]} •{" "}
                      {FURNISHING_LABELS[listing.furnishing]}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">
                      {formatINR(listing.rent_monthly)}
                      <span className="text-xs font-normal text-slate-500">/mo</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Deposit {formatINR(listing.deposit)}
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0">
                  <p className="line-clamp-1 max-w-xl text-sm text-slate-600">
                    {listing.description}
                  </p>
                  <div className="flex items-center gap-2">
                    <Link href={`/rooms/${listing.id}`}>
                      <Button size="sm" variant="ghost">
                        View Page
                      </Button>
                    </Link>
                    <OwnerRoomActions
                      listingId={listing.id}
                      isAvailable={listing.status === "active"}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function OwnerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl animate-pulse space-y-4 p-8">
          <div className="h-8 w-52 rounded-lg bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-slate-200" />
            ))}
          </div>
        </div>
      }
    >
      <OwnerDashboardContent />
    </Suspense>
  );
}
