export type UserRole = "owner" | "tenant";

export type RoomType = "single" | "shared" | "1rk" | "1bhk" | "pg";

export type FurnishingType = "unfurnished" | "semi" | "fully";

export type GenderPreference = "any" | "male" | "female";

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  verified_email?: boolean;
  created_at?: string;
}

export interface RoomScanReport {
  suggestedTitle: string;
  roomType: RoomType;
  furnishing: FurnishingType;
  lighting: "natural_bright" | "moderate" | "dim";
  cleanlinessRating: number;
  estimatedSizeSqft: number | null;
  detectedItems: string[];
  suggestedAmenities: string[];
  conditionNotes: string[];
  summary: string;
  suggestedMonthlyRentInr: number | null;
  disclaimer: string;
}

export interface ListingMedia {
  id: string;
  listing_id: string;
  media_type?: "video" | "image" | string | null;
  type?: "video" | "image" | string | null;
  storage_path?: string | null;
  url?: string | null;
  public_url?: string | null;
  created_at?: string;
}

export interface Listing {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  rent_monthly: number;
  deposit: number;
  room_type: RoomType;
  furnishing: FurnishingType;
  gender_preference: GenderPreference;
  address_text: string | null;
  locality: string;
  city: string;
  amenities: string[];
  rules: string[] | string | null;
  ai_scan_report: RoomScanReport | null;
  ai_scan_verified: boolean;
  status: "active" | "rented" | "paused";
  created_at: string;
  updated_at?: string;
  listing_media?: ListingMedia[];
  owner?: {
    full_name: string | null;
    verified_email?: boolean | null;
  } | null;
}

export interface ParsedSearchFilters {
  locality: string | null;
  city: string | null;
  maxRent: number | null;
  minRent: number | null;
  roomType: RoomType | null;
  furnishing: FurnishingType | null;
  genderPreference: GenderPreference | null;
  amenities: string[];
  keywords: string[];
  explanation: string;
}

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  single: "Single Room",
  shared: "Shared Room",
  "1rk": "1 RK",
  "1bhk": "1 BHK",
  pg: "PG / Hostel",
};

export const FURNISHING_LABELS: Record<FurnishingType, string> = {
  unfurnished: "Unfurnished",
  semi: "Semi-Furnished",
  fully: "Fully Furnished",
};

export const GENDER_PREFERENCE_LABELS: Record<GenderPreference, string> = {
  any: "Any Gender",
  male: "Male Only",
  female: "Female Only",
};

export const COMMON_AMENITIES = [
  "Wi-Fi",
  "AC",
  "Attached Bathroom",
  "Wardrobe",
  "Study Table",
  "Bed & Mattress",
  "Geyser",
  "Balcony",
  "Washing Machine",
  "Power Backup",
  "Parking",
  "RO Water",
] as const;

export const COMMON_RULES = [
  "No smoking indoors",
  "Visitors allowed till 10 PM",
  "No loud music after 11 PM",
  "Pets not allowed",
  "1 month notice period",
  "ID proof required",
] as const;

export function normalizeRules(rules: string[] | string | null | undefined): string[] {
  if (!rules) return [];
  if (Array.isArray(rules)) return rules.filter(Boolean);
  return rules
    .split(/\r?\n|,/)
    .map((r) => r.trim())
    .filter(Boolean);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
