import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  FURNISHING_LABELS,
  GENDER_PREFERENCE_LABELS,
  ROOM_TYPE_LABELS,
  formatINR,
  normalizeRules,
  type Listing,
  type ListingMedia,
} from "@/types/room";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select("title, locality, city, rent_monthly")
    .eq("id", id)
    .maybeSingle();

  if (!data) {
    return {
      title: "Room Not Found",
    };
  }

  return {
    title: `${data.title} — ${formatINR(data.rent_monthly)}/mo`,
    description: `Direct owner rental in ${data.locality}, ${data.city} with zero brokerage on RoomMate AI.`,
  };
}

function resolveMediaUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  item: ListingMedia
): string | null {
  if (item.url) return item.url;
  if (item.public_url) return item.public_url;
  if (item.storage_path) {
    const { data } = supabase.storage
      .from("listing-media")
      .getPublicUrl(item.storage_path);
    return data.publicUrl;
  }
  return null;
}

function isVideoMedia(item: ListingMedia, resolvedUrl: string | null): boolean {
  const kind = (item.media_type ?? item.type ?? "").toLowerCase();
  if (kind.includes("video")) return true;
  if (kind.includes("image")) return false;
  if (!resolvedUrl) return false;
  return /\.(mp4|webm|mov|mkv)(\?|$)/i.test(resolvedUrl);
}

async function RoomDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const supabase = await createClient();

  const [listingResult, mediaResult, userResult] = await Promise.all([
    supabase.from("listings").select("*").eq("id", id).maybeSingle(),
    supabase.from("listing_media").select("*").eq("listing_id", id),
    supabase.auth.getUser(),
  ]);

  if (!listingResult.data) {
    notFound();
  }

  const listing = listingResult.data as Listing;
  const currentUser = userResult.data.user;

  const { data: ownerProfile } = await supabase
    .from("profiles")
    .select("full_name, verified_email")
    .eq("id", listing.owner_id)
    .maybeSingle();

  const mediaRows = (mediaResult.data ?? []) as ListingMedia[];
  const resolvedMedia = mediaRows
    .map((item) => {
      const url = resolveMediaUrl(supabase, item);
      return url ? { id: item.id, url, isVideo: isVideoMedia(item, url) } : null;
    })
    .filter((m): m is { id: string; url: string; isVideo: boolean } => m !== null);

  const videoMedia = resolvedMedia.find((m) => m.isVideo);
  const imageMedia = resolvedMedia.filter((m) => !m.isVideo);
  const rulesList = normalizeRules(listing.rules);
  const report = listing.ai_scan_report;

  const chatHref = currentUser
    ? `/chat?listingId=${listing.id}&ownerId=${listing.owner_id}`
    : `/login?redirectTo=/rooms/${listing.id}`;

  return (
    <div className="space-y-6">
      <Link
        href="/rooms"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all rooms
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={listing.status === "active" ? "verified" : "warning"}>
                  {listing.status === "active" ? "Available Now" : "Currently Rented"}
                </Badge>
                <Badge>{ROOM_TYPE_LABELS[listing.room_type]}</Badge>
                <Badge>{FURNISHING_LABELS[listing.furnishing]}</Badge>
                <Badge>{GENDER_PREFERENCE_LABELS[listing.gender_preference]}</Badge>
                {listing.ai_scan_verified && (
                  <Badge variant="verified">
                    <CheckCircle2 className="h-3 w-3" />
                    Owner Verified
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {listing.title}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400" />
                {listing.address_text ? `${listing.address_text}, ` : ""}
                {listing.locality}, {listing.city}
              </p>
            </CardHeader>

            {(videoMedia || imageMedia.length > 0) && (
              <CardContent className="space-y-3 pt-0">
                {videoMedia && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                    <video
                      src={videoMedia.url}
                      controls
                      preload="metadata"
                      className="aspect-video w-full object-contain"
                    />
                  </div>
                )}

                {imageMedia.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {imageMedia.map((img) => (
                      <div
                        key={img.id}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={listing.title}
                          className="aspect-video w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>About this room</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-700">
              <p className="whitespace-pre-line leading-relaxed">{listing.description}</p>

              <div className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Room Type</p>
                  <p className="font-medium text-slate-900">
                    {ROOM_TYPE_LABELS[listing.room_type]}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Furnishing</p>
                  <p className="font-medium text-slate-900">
                    {FURNISHING_LABELS[listing.furnishing]}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Gender Preference</p>
                  <p className="font-medium text-slate-900">
                    {GENDER_PREFERENCE_LABELS[listing.gender_preference]}
                  </p>
                </div>
              </div>

              {listing.amenities && listing.amenities.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Amenities
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {listing.amenities.map((amenity) => (
                      <Badge key={amenity}>{amenity}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {rulesList.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    House Rules
                  </h3>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {rulesList.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {report && (
            <Card className="border-indigo-200">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="ai">
                    <Sparkles className="h-3 w-3" />
                    Gemini AI Walkthrough Report
                  </Badge>
                  <div className="flex flex-wrap gap-2">
                    <Badge>Lighting: {report.lighting.replace("_", " ")}</Badge>
                    <Badge variant="verified">
                      Cleanliness: {report.cleanlinessRating}/5
                    </Badge>
                    {report.estimatedSizeSqft && (
                      <Badge>~{report.estimatedSizeSqft} sq ft</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-slate-700">
                <p>{report.summary}</p>

                {report.detectedItems.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Observed Items in Video
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {report.detectedItems.map((item) => (
                        <Badge key={item}>{item}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {report.conditionNotes.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Condition Notes
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                      {report.conditionNotes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                  {report.disclaimer}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card className="sticky top-24">
            <CardHeader>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Monthly Rent
              </p>
              <p className="text-3xl font-bold text-slate-900">
                {formatINR(listing.rent_monthly)}
                <span className="text-sm font-normal text-slate-500">/month</span>
              </p>
              <p className="text-xs text-slate-600">
                Security Deposit: {formatINR(listing.deposit)} • Zero Brokerage
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <UserCheck className="h-5 w-5 text-indigo-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {ownerProfile?.full_name || "Property Owner"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {ownerProfile?.verified_email ? "Verified Owner" : "Direct Owner Listing"}
                  </p>
                </div>
              </div>

              <Link href={chatHref} className="block">
                <Button className="w-full" size="lg" disabled={listing.status !== "active"}>
                  <MessageSquare className="h-4 w-4" />
                  {currentUser ? "Message Owner Directly" : "Log in to Contact Owner"}
                </Button>
              </Link>

              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  100% direct owner connection. Never pay an advance before inspecting the room or
                  signing a digital agreement.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function RoomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="animate-pulse space-y-6">
              <div className="h-5 w-36 rounded bg-slate-200" />
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="h-80 rounded-xl bg-slate-200 lg:col-span-2" />
                <div className="h-64 rounded-xl bg-slate-200" />
              </div>
            </div>
          }
        >
          <RoomDetailContent paramsPromise={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
