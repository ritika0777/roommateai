import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { parseRoomSearchQuery } from "@/lib/ai/gemini";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SmartSearchBar } from "@/components/listings/SmartSearchBar";
import { RoomCard } from "@/components/listings/RoomCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import {
  FURNISHING_LABELS,
  GENDER_PREFERENCE_LABELS,
  ROOM_TYPE_LABELS,
  formatINR,
  type FurnishingType,
  type GenderPreference,
  type Listing,
  type ParsedSearchFilters,
  type RoomType,
} from "@/types/room";

export const metadata: Metadata = {
  title: "Browse Rooms",
  description: "Search owner-verified rooms with Gemini AI natural language filters.",
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function firstParam(record: SearchParamsRecord, key: string): string | undefined {
  const val = record[key];
  return Array.isArray(val) ? val[0] : val;
}

async function resolveFilters(searchParams: SearchParamsRecord): Promise<{
  rawQuery: string;
  filters: ParsedSearchFilters;
  hasActiveFilters: boolean;
}> {
  const rawQuery = (firstParam(searchParams, "q") ?? "").trim();
  const alreadyParsed = firstParam(searchParams, "parsed") === "1";

  let base: ParsedSearchFilters = {
    locality: null,
    city: null,
    maxRent: null,
    minRent: null,
    roomType: null,
    furnishing: null,
    genderPreference: null,
    amenities: [],
    keywords: [],
    explanation: "",
  };

  if (rawQuery && !alreadyParsed) {
    base = await parseRoomSearchQuery(rawQuery);
  } else if (rawQuery && alreadyParsed) {
    base.explanation = firstParam(searchParams, "explanation") ?? `Results for "${rawQuery}"`;
  }

  const locality = firstParam(searchParams, "locality") ?? base.locality;
  const city = firstParam(searchParams, "city") ?? base.city;
  const maxRentParam = firstParam(searchParams, "maxRent");
  const minRentParam = firstParam(searchParams, "minRent");
  const roomType = (firstParam(searchParams, "roomType") as RoomType | undefined) ?? base.roomType;
  const furnishing =
    (firstParam(searchParams, "furnishing") as FurnishingType | undefined) ?? base.furnishing;
  const genderPreference =
    (firstParam(searchParams, "genderPreference") as GenderPreference | undefined) ??
    base.genderPreference;

  const amenitiesParam = firstParam(searchParams, "amenities");
  const amenities = amenitiesParam
    ? amenitiesParam.split(",").map((s) => s.trim()).filter(Boolean)
    : base.amenities;

  const keywordsParam = firstParam(searchParams, "keywords");
  const keywords = keywordsParam
    ? keywordsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : base.keywords;

  const maxRent = maxRentParam ? Number.parseInt(maxRentParam, 10) || null : base.maxRent;
  const minRent = minRentParam ? Number.parseInt(minRentParam, 10) || null : base.minRent;

  const filters: ParsedSearchFilters = {
    locality: locality ?? null,
    city: city ?? null,
    maxRent,
    minRent,
    roomType: roomType ?? null,
    furnishing: furnishing ?? null,
    genderPreference: genderPreference ?? null,
    amenities,
    keywords,
    explanation: base.explanation,
  };

  const hasActiveFilters = Boolean(
    rawQuery ||
      filters.locality ||
      filters.city ||
      filters.maxRent ||
      filters.minRent ||
      filters.roomType ||
      filters.furnishing ||
      filters.genderPreference ||
      filters.amenities.length > 0
  );

  return { rawQuery, filters, hasActiveFilters };
}

async function RoomsExplorer({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<SearchParamsRecord>;
}) {
  const searchParams = await searchParamsPromise;
  const { rawQuery, filters, hasActiveFilters } = await resolveFilters(searchParams);

  const supabase = await createClient();
  let query = supabase
    .from("listings")
    .select("*")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(60);

  if (filters.roomType) {
    query = query.eq("room_type", filters.roomType);
  }
  if (filters.furnishing) {
    query = query.eq("furnishing", filters.furnishing);
  }
  if (filters.genderPreference && filters.genderPreference !== "any") {
    query = query.in("gender_preference", [filters.genderPreference, "any"]);
  }
  if (filters.maxRent) {
    query = query.lte("rent_monthly", filters.maxRent);
  }
  if (filters.minRent) {
    query = query.gte("rent_monthly", filters.minRent);
  }
  if (filters.locality) {
    query = query.ilike("locality", `%${filters.locality}%`);
  }
  if (filters.city) {
    query = query.ilike("city", `%${filters.city}%`);
  }

  const { data: rows, error } = await query;
  let listings = (rows ?? []) as Listing[];

  if (filters.amenities.length > 0) {
    const wanted = filters.amenities.map((a) => a.toLowerCase());
    listings = listings.filter((listing) => {
      const haystack = (listing.amenities ?? []).map((a) => a.toLowerCase()).join(" ");
      return wanted.every((w) => haystack.includes(w));
    });
  }

  if (filters.keywords.length > 0) {
    const terms = filters.keywords.map((k) => k.toLowerCase());
    listings = listings.filter((listing) => {
      const text = `${listing.title} ${listing.description} ${listing.locality} ${listing.city}`.toLowerCase();
      return terms.some((t) => text.includes(t));
    });
  }

  return (
    <div className="space-y-6">
      <SmartSearchBar
        initialQuery={rawQuery}
        initialRoomType={filters.roomType ?? ""}
        initialFurnishing={filters.furnishing ?? ""}
        initialGenderPreference={filters.genderPreference ?? ""}
        initialMaxRent={filters.maxRent ? String(filters.maxRent) : ""}
      />

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-800">
              <Sparkles className="h-3.5 w-3.5" />
              {filters.explanation || "Active Filters"}:
            </span>
            {filters.roomType && <Badge variant="ai">{ROOM_TYPE_LABELS[filters.roomType]}</Badge>}
            {filters.furnishing && (
              <Badge variant="ai">{FURNISHING_LABELS[filters.furnishing]}</Badge>
            )}
            {filters.locality && <Badge variant="ai">Near {filters.locality}</Badge>}
            {filters.city && <Badge variant="ai">{filters.city}</Badge>}
            {filters.maxRent && (
              <Badge variant="ai">Max {formatINR(filters.maxRent)}/mo</Badge>
            )}
            {filters.minRent && (
              <Badge variant="ai">Min {formatINR(filters.minRent)}/mo</Badge>
            )}
            {filters.genderPreference && filters.genderPreference !== "any" && (
              <Badge variant="ai">
                {GENDER_PREFERENCE_LABELS[filters.genderPreference]}
              </Badge>
            )}
            {filters.amenities.map((amenity) => (
              <Badge key={amenity} variant="ai">
                {amenity}
              </Badge>
            ))}
          </div>

          <Link href="/rooms" className="text-xs font-medium text-indigo-700 hover:underline">
            Reset all
          </Link>
        </div>
      )}

      {error && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4 text-sm text-amber-800">
            Unable to load listings from Supabase ({error.message}).
          </CardContent>
        </Card>
      )}

      {!error && listings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-base font-semibold text-slate-900">
              No matching rooms found
            </p>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              Try widening your budget or clearing some filters, or check back as owners post new
              AI-scanned listings.
            </p>
            <div className="mt-5 flex gap-3">
              <Link href="/rooms">
                <Button variant="outline">View All Rooms</Button>
              </Link>
              <Link href="/owner/create">
                <Button>List a Room</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="text-xs font-medium text-slate-500">
            Showing {listings.length} available {listings.length === 1 ? "room" : "rooms"}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => (
              <RoomCard key={listing.id} listing={listing} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Find Your Next Room
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Zero brokerage. Search naturally with Gemini AI and inspect owner-verified room reports.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-56 animate-pulse rounded-xl bg-slate-200" />
                ))}
              </div>
            </div>
          }
        >
          <RoomsExplorer searchParamsPromise={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
