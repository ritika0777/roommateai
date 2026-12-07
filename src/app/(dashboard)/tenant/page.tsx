import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, MapPin, MessageSquare, Search, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  FURNISHING_LABELS,
  ROOM_TYPE_LABELS,
  formatINR,
  type Listing,
} from "@/types/room";

export const metadata: Metadata = {
  title: "Tenant Dashboard",
  description: "Search rooms with AI, connect directly with owners, and manage rental agreements.",
};

async function TenantDashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectTo=/tenant");
  }

  if (user.user_metadata?.role === "owner") {
    redirect("/owner");
  }

  const { data: listingsData, error } = await supabase
    .from("listings")
    .select("*")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(6);

  const listings = (listingsData ?? []) as Listing[];
  const userName = (user.user_metadata?.full_name as string | undefined) ?? user.email;

  return (
    <DashboardShell role="tenant" userName={userName}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome{userName ? `, ${userName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Describe your ideal room in plain English and let Gemini find matching listings.
          </p>
        </div>

        <Card>
          <CardContent className="p-5">
            <form action="/rooms" method="GET" className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  name="q"
                  type="text"
                  placeholder="e.g. Fully furnished single room near Vijay Nagar under 7000 with Wi-Fi"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <Button type="submit" className="h-10">
                <Sparkles className="h-4 w-4" />
                AI Smart Search
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Link href="/rooms">
            <Card className="h-full transition-colors hover:border-indigo-300">
              <CardHeader className="pb-2">
                <Search className="mb-1 h-5 w-5 text-indigo-600" />
                <CardTitle>Browse Rooms</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-600">
                Explore owner-verified rooms with AI walkthrough summaries.
              </CardContent>
            </Card>
          </Link>

          <Link href="/chat">
            <Card className="h-full transition-colors hover:border-indigo-300">
              <CardHeader className="pb-2">
                <MessageSquare className="mb-1 h-5 w-5 text-indigo-600" />
                <CardTitle>Direct Owner Chat</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-600">
                Message landlords directly without broker fees.
              </CardContent>
            </Card>
          </Link>

          <Link href="/documents">
            <Card className="h-full transition-colors hover:border-indigo-300">
              <CardHeader className="pb-2">
                <FileText className="mb-1 h-5 w-5 text-indigo-600" />
                <CardTitle>Rental Agreements</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-600">
                View and download your private rental agreement PDFs.
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recently Listed Rooms</h2>
            <Link href="/rooms" className="text-sm font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </div>

          {error && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-4 text-sm text-amber-800">
                Could not fetch recent rooms ({error.message}).
              </CardContent>
            </Card>
          )}

          {!error && listings.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-600">
                No available rooms found yet. Try broadening your search in{" "}
                <Link href="/rooms" className="font-medium text-indigo-600 underline">
                  Browse Rooms
                </Link>
                .
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <Link key={listing.id} href={`/rooms/${listing.id}`}>
                  <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
                    <CardHeader className="space-y-2 pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge>{ROOM_TYPE_LABELS[listing.room_type]}</Badge>
                        {(listing.ai_scan_verified || listing.ai_scan_report) && (
                          <Badge variant="ai">
                            <Sparkles className="h-3 w-3" />
                            AI Report
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="line-clamp-1">{listing.title}</CardTitle>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" />
                        {listing.locality}, {listing.city}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-2 pt-0">
                      <p className="line-clamp-2 text-xs text-slate-600">{listing.description}</p>
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-base font-bold text-slate-900">
                          {formatINR(listing.rent_monthly)}
                          <span className="text-xs font-normal text-slate-500">/mo</span>
                        </span>
                        <span className="text-xs text-slate-500">
                          {FURNISHING_LABELS[listing.furnishing]}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}

export default function TenantDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl animate-pulse space-y-4 p-8">
          <div className="h-8 w-52 rounded-lg bg-slate-200" />
          <div className="h-20 rounded-xl bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 rounded-xl bg-slate-200" />
            ))}
          </div>
        </div>
      }
    >
      <TenantDashboardContent />
    </Suspense>
  );
}
