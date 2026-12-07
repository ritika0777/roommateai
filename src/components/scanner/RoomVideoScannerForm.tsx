"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Sparkles,
  UploadCloud,
  Video,
  AlertTriangle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createListingSchema } from "@/lib/validators/room";
import {
  COMMON_AMENITIES,
  COMMON_RULES,
  FURNISHING_LABELS,
  GENDER_PREFERENCE_LABELS,
  ROOM_TYPE_LABELS,
  formatINR,
  type FurnishingType,
  type GenderPreference,
  type RoomScanReport,
  type RoomType,
} from "@/types/room";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface RoomVideoScannerFormProps {
  ownerId: string;
}

export function RoomVideoScannerForm({ ownerId }: RoomVideoScannerFormProps) {
  const router = useRouter();

  // Video & AI Scan State
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [scanNotes, setScanNotes] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanReport, setScanReport] = useState<RoomScanReport | null>(null);

  // Listing Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("Indore");
  const [locality, setLocality] = useState("");
  const [addressText, setAddressText] = useState("");
  const [rentMonthly, setRentMonthly] = useState("");
  const [deposit, setDeposit] = useState("");
  const [roomType, setRoomType] = useState<RoomType>("single");
  const [furnishing, setFurnishing] = useState<FurnishingType>("fully");
  const [genderPreference, setGenderPreference] = useState<GenderPreference>("any");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [rules, setRules] = useState<string[]>([]);
  const [customRule, setCustomRule] = useState("");
  const [aiScanVerified, setAiScanVerified] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const videoPreviewUrl = useMemo(() => {
    if (!videoFile || !videoFile.type.startsWith("video/")) return null;
    return URL.createObjectURL(videoFile);
  }, [videoFile]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  function toggleAmenity(item: string) {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  function toggleRule(item: string) {
    setRules((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  function addCustomRule() {
    const trimmed = customRule.trim();
    if (!trimmed) return;
    if (!rules.includes(trimmed)) {
      setRules((prev) => [...prev, trimmed]);
    }
    setCustomRule("");
  }

  async function handleScanVideo() {
    if (!videoFile) {
      setScanError("Please select a walkthrough video or room photo first.");
      return;
    }

    setScanError(null);
    setScanning(true);

    try {
      const formData = new FormData();
      formData.append("video", videoFile);
      if (scanNotes.trim()) {
        formData.append("notes", scanNotes.trim());
      }

      const res = await fetch("/api/ai/scan-room", {
        method: "POST",
        body: formData,
      });

      const payload = await res.json();
      if (!res.ok) {
        setScanError(payload.error || "Failed to scan walkthrough video.");
        return;
      }

      const report = payload.report as RoomScanReport;
      setScanReport(report);

      // Auto-populate form fields for owner review
      setTitle(report.suggestedTitle);
      setDescription(report.summary);
      setRoomType(report.roomType);
      setFurnishing(report.furnishing);
      if (!rentMonthly && report.suggestedMonthlyRentInr) {
        setRentMonthly(String(report.suggestedMonthlyRentInr));
      }
      if (report.suggestedAmenities.length > 0) {
        setAmenities(Array.from(new Set(report.suggestedAmenities)));
      }
    } catch {
      setScanError("Network error while contacting Gemini AI scanner.");
    } finally {
      setScanning(false);
    }
  }

  async function handlePublish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setStorageWarning(null);

    const parsed = createListingSchema.safeParse({
      title,
      description,
      city,
      locality,
      address_text: addressText || null,
      rent_monthly: Number(rentMonthly),
      deposit: Number(deposit || 0),
      room_type: roomType,
      furnishing,
      gender_preference: genderPreference,
      amenities,
      rules,
      ai_scan_verified: aiScanVerified,
    });

    if (!parsed.success) {
      setSubmitError(parsed.error.issues[0]?.message ?? "Please check your form fields.");
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();

      const { data: inserted, error: insertError } = await supabase
        .from("listings")
        .insert({
          owner_id: ownerId,
          title: parsed.data.title,
          description: parsed.data.description,
          city: parsed.data.city,
          locality: parsed.data.locality,
          address_text: parsed.data.address_text ?? null,
          rent_monthly: parsed.data.rent_monthly,
          deposit: parsed.data.deposit,
          room_type: parsed.data.room_type,
          furnishing: parsed.data.furnishing,
          gender_preference: parsed.data.gender_preference,
          amenities: parsed.data.amenities,
          rules: parsed.data.rules,
          ai_scan_report: scanReport,
          ai_scan_verified: true,
          status: "active",
        })
        .select("id")
        .single();

      if (insertError) {
        setSubmitError(insertError.message);
        return;
      }

      if (inserted?.id && videoFile) {
        const ext = videoFile.name.split(".").pop() || "mp4";
        const filePath = `${ownerId}/${inserted.id}/${Date.now()}.${ext}`;
        const mediaType = videoFile.type.startsWith("video/") ? "video" : "image";

        const { error: uploadError } = await supabase.storage
          .from("listing-media")
          .upload(filePath, videoFile, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          setStorageWarning(
            `Listing saved, but media upload to listing-media skipped (${uploadError.message}).`
          );
        } else {
          const { data: publicUrlData } = supabase.storage
            .from("listing-media")
            .getPublicUrl(filePath);

          const { error: mediaInsertError } = await supabase
            .from("listing_media")
            .insert({
              listing_id: inserted.id,
              media_type: mediaType,
              storage_path: filePath,
              public_url: publicUrlData.publicUrl,
            });

          if (mediaInsertError) {
            setStorageWarning(
              `Listing saved, but media metadata insert failed (${mediaInsertError.message}).`
            );
          }
        }
      }

      router.push(inserted?.id ? `/rooms/${inserted.id}` : "/owner");
      router.refresh();
    } catch {
      setSubmitError("Unexpected error while saving your listing.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Gemini AI Walkthrough Video Scanner */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <Badge variant="ai" className="mb-2">
              <Sparkles className="h-3 w-3" />
              Powered by Gemini AI
            </Badge>
            <CardTitle className="text-lg">
              1. Scan Room Walkthrough Video
            </CardTitle>
            <p className="mt-1 text-sm text-slate-600">
              Upload a short 10–30s walkthrough clip (MP4/WebM/MOV, max 40 MB). Gemini will detect
              furniture, lighting, and condition to draft your listing.
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <label className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40">
              <UploadCloud className="mb-2 h-8 w-8 text-indigo-600" />
              <span className="text-sm font-medium text-slate-900">
                {videoFile ? videoFile.name : "Choose walkthrough video"}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                MP4, WebM, MOV up to 40 MB (or room photo fallback)
              </span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setVideoFile(file);
                  setScanError(null);
                }}
              />
            </label>

            {videoPreviewUrl && (
              <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 sm:w-72">
                <video
                  src={videoPreviewUrl}
                  controls
                  className="aspect-video w-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={scanNotes}
              onChange={(e) => setScanNotes(e.target.value)}
              placeholder="Optional notes for AI (e.g., 2nd floor, attached washroom, Wi-Fi included)"
              className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <Button
              type="button"
              onClick={handleScanVideo}
              disabled={!videoFile || scanning}
              className="h-10 shrink-0"
            >
              {scanning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scanning video...
                </>
              ) : (
                <>
                  <Video className="h-4 w-4" />
                  Scan Room with Gemini AI
                </>
              )}
            </Button>
          </div>

          {scanError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          {scanReport && (
            <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-indigo-950">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  AI Room Walkthrough Report Ready
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="ai">
                    Lighting: {scanReport.lighting.replace("_", " ")}
                  </Badge>
                  <Badge variant="verified">
                    Cleanliness: {scanReport.cleanlinessRating}/5
                  </Badge>
                  {scanReport.estimatedSizeSqft && (
                    <Badge>~{scanReport.estimatedSizeSqft} sq ft</Badge>
                  )}
                  {scanReport.suggestedMonthlyRentInr && (
                    <Badge>
                      Est. {formatINR(scanReport.suggestedMonthlyRentInr)}/mo
                    </Badge>
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-700">{scanReport.summary}</p>

              {scanReport.detectedItems.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Detected Items
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {scanReport.detectedItems.map((item) => (
                      <Badge key={item}>{item}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {scanReport.conditionNotes.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                  {scanReport.conditionNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              )}

              <p className="text-xs text-slate-500">{scanReport.disclaimer}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Owner-Verified Listing Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            2. Review Details & Publish Listing
          </CardTitle>
          <p className="text-sm text-slate-600">
            Verify all AI-detected attributes and add rent, rules, and location details.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePublish} className="space-y-5">
            {submitError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {submitError}
              </div>
            )}

            {storageWarning && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {storageWarning}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="title" className="block text-sm font-medium text-slate-700">
                Listing title
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Bright furnished single room near Vijay Nagar Square"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="city" className="block text-sm font-medium text-slate-700">
                  City
                </label>
                <input
                  id="city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Indore"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="locality" className="block text-sm font-medium text-slate-700">
                  Locality / Neighborhood
                </label>
                <input
                  id="locality"
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Vijay Nagar"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="addressText" className="block text-sm font-medium text-slate-700">
                Street address / Landmark <span className="text-xs text-slate-400">(optional)</span>
              </label>
              <input
                id="addressText"
                type="text"
                value={addressText}
                onChange={(e) => setAddressText(e.target.value)}
                placeholder="Scheme No. 54, behind Meghdoot Garden"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="rentMonthly" className="block text-sm font-medium text-slate-700">
                  Monthly Rent (₹)
                </label>
                <input
                  id="rentMonthly"
                  type="number"
                  required
                  min={500}
                  value={rentMonthly}
                  onChange={(e) => setRentMonthly(e.target.value)}
                  placeholder="5500"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="deposit" className="block text-sm font-medium text-slate-700">
                  Security Deposit (₹)
                </label>
                <input
                  id="deposit"
                  type="number"
                  min={0}
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  placeholder="5500"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="roomType" className="block text-sm font-medium text-slate-700">
                  Room Type
                </label>
                <select
                  id="roomType"
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value as RoomType)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {Object.entries(ROOM_TYPE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="furnishing" className="block text-sm font-medium text-slate-700">
                  Furnishing
                </label>
                <select
                  id="furnishing"
                  value={furnishing}
                  onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {Object.entries(FURNISHING_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="genderPreference" className="block text-sm font-medium text-slate-700">
                  Gender Preference
                </label>
                <select
                  id="genderPreference"
                  value={genderPreference}
                  onChange={(e) => setGenderPreference(e.target.value as GenderPreference)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {Object.entries(GENDER_PREFERENCE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-700">Amenities</span>
              <div className="flex flex-wrap gap-2">
                {COMMON_AMENITIES.map((item) => {
                  const selected = amenities.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleAmenity(item)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        selected
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-700">House Rules</span>
              <div className="flex flex-wrap gap-2">
                {COMMON_RULES.map((rule) => {
                  const selected = rules.includes(rule);
                  return (
                    <button
                      key={rule}
                      type="button"
                      onClick={() => toggleRule(rule)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        selected
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      {rule}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={customRule}
                  onChange={(e) => setCustomRule(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomRule();
                    }
                  }}
                  placeholder="Add a custom rule (e.g., Gate closes at 11 PM)"
                  className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
                <Button type="button" size="sm" variant="outline" onClick={addCustomRule}>
                  Add Rule
                </Button>
              </div>
              {rules.filter((r) => !(COMMON_RULES as readonly string[]).includes(r)).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rules
                    .filter((r) => !(COMMON_RULES as readonly string[]).includes(r))
                    .map((rule) => (
                      <button
                        key={rule}
                        type="button"
                        onClick={() => toggleRule(rule)}
                        className="rounded-full border border-indigo-600 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                      >
                        {rule} ×
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe natural light, house rules, nearby landmarks, and included bills..."
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={aiScanVerified}
                onChange={(e) => setAiScanVerified(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>
                I have reviewed all details (including any AI-generated walkthrough report) and
                confirm they accurately reflect the room.
              </span>
            </label>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/owner")}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  "Publish Room Listing"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
