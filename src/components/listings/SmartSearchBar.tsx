"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, Sparkles, X } from "lucide-react";
import type { ParsedSearchFilters } from "@/types/room";
import { Button } from "@/components/ui/Button";

interface SmartSearchBarProps {
  initialQuery?: string;
  initialMaxRent?: string;
  initialRoomType?: string;
  initialFurnishing?: string;
  initialGenderPreference?: string;
}

export function SmartSearchBar({
  initialQuery = "",
  initialMaxRent = "",
  initialRoomType = "",
  initialFurnishing = "",
  initialGenderPreference = "",
}: SmartSearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [roomType, setRoomType] = useState(initialRoomType);
  const [furnishing, setFurnishing] = useState(initialFurnishing);
  const [genderPreference, setGenderPreference] = useState(initialGenderPreference);
  const [maxRent, setMaxRent] = useState(initialMaxRent);
  const [parsing, setParsing] = useState(false);

  async function handleSmartSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();

    if (!trimmed && !roomType && !furnishing && !genderPreference && !maxRent) {
      router.push("/rooms");
      return;
    }

    if (!trimmed) {
      const params = new URLSearchParams();
      if (roomType) params.set("roomType", roomType);
      if (furnishing) params.set("furnishing", furnishing);
      if (genderPreference) params.set("genderPreference", genderPreference);
      if (maxRent) params.set("maxRent", maxRent);
      router.push(`/rooms?${params.toString()}`);
      return;
    }

    setParsing(true);
    try {
      const res = await fetch("/api/ai/parse-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      const params = new URLSearchParams();
      params.set("q", trimmed);

      if (res.ok) {
        const data = (await res.json()) as { filters: ParsedSearchFilters };
        const f = data.filters;
        params.set("parsed", "1");
        if (f.locality) params.set("locality", f.locality);
        if (f.city) params.set("city", f.city);
        if (f.maxRent) params.set("maxRent", String(f.maxRent));
        if (f.minRent) params.set("minRent", String(f.minRent));
        if (f.roomType) params.set("roomType", f.roomType);
        if (f.furnishing) params.set("furnishing", f.furnishing);
        if (f.genderPreference) params.set("genderPreference", f.genderPreference);
        if (f.amenities.length > 0) params.set("amenities", f.amenities.join(","));
        if (f.keywords.length > 0) params.set("keywords", f.keywords.join(","));
        if (f.explanation) params.set("explanation", f.explanation);
      }

      // Preserve explicit dropdown overrides if selected
      if (roomType) params.set("roomType", roomType);
      if (furnishing) params.set("furnishing", furnishing);
      if (genderPreference) params.set("genderPreference", genderPreference);
      if (maxRent) params.set("maxRent", maxRent);

      router.push(`/rooms?${params.toString()}`);
    } finally {
      setParsing(false);
    }
  }

  function handleReset() {
    setQuery("");
    setRoomType("");
    setFurnishing("");
    setGenderPreference("");
    setMaxRent("");
    router.push("/rooms");
  }

  return (
    <form
      onSubmit={handleSmartSearch}
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try: Fully furnished single room near Vijay Nagar under 6000 with Wi-Fi"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <Button type="submit" disabled={parsing} className="h-10 shrink-0">
          {parsing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Parsing...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Smart Search
            </>
          )}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by room type"
          value={roomType}
          onChange={(e) => setRoomType(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Any Room Type</option>
          <option value="single">Single Room</option>
          <option value="shared">Shared Room</option>
          <option value="1rk">1 RK</option>
          <option value="1bhk">1 BHK</option>
          <option value="pg">PG / Hostel</option>
        </select>

        <select
          aria-label="Filter by furnishing"
          value={furnishing}
          onChange={(e) => setFurnishing(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Any Furnishing</option>
          <option value="fully">Fully Furnished</option>
          <option value="semi">Semi-Furnished</option>
          <option value="unfurnished">Unfurnished</option>
        </select>

        <select
          aria-label="Filter by gender preference"
          value={genderPreference}
          onChange={(e) => setGenderPreference(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Any Gender</option>
          <option value="male">Male Only</option>
          <option value="female">Female Only</option>
        </select>

        <select
          aria-label="Filter by max rent"
          value={maxRent}
          onChange={(e) => setMaxRent(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Any Budget</option>
          <option value="5000">Under ₹5,000</option>
          <option value="8000">Under ₹8,000</option>
          <option value="12000">Under ₹12,000</option>
          <option value="18000">Under ₹18,000</option>
        </select>

        {(query || roomType || furnishing || genderPreference || maxRent) && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>
    </form>
  );
}
