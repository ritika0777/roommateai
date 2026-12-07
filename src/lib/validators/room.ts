import { z } from "zod";

export const roomTypeSchema = z.enum(["single", "shared", "1rk", "1bhk", "pg"]);
export const furnishingSchema = z.enum(["unfurnished", "semi", "fully"]);
export const genderPreferenceSchema = z.enum(["any", "male", "female"]);

export const roomScanReportSchema = z.object({
  suggestedTitle: z.string().min(3).max(140),
  roomType: roomTypeSchema,
  furnishing: furnishingSchema,
  lighting: z.enum(["natural_bright", "moderate", "dim"]),
  cleanlinessRating: z.number().min(1).max(5),
  estimatedSizeSqft: z.number().int().positive().nullable(),
  detectedItems: z.array(z.string()).max(30),
  suggestedAmenities: z.array(z.string()).max(20),
  conditionNotes: z.array(z.string()).max(15),
  summary: z.string().min(10).max(1000),
  suggestedMonthlyRentInr: z.number().int().positive().nullable(),
  disclaimer: z.string().default(
    "AI-generated from uploaded walkthrough video frames; requires owner review and confirmation."
  ),
});

export const parsedSearchFiltersSchema = z.object({
  locality: z.string().trim().min(1).nullable(),
  city: z.string().trim().min(1).nullable(),
  maxRent: z.number().int().positive().nullable(),
  minRent: z.number().int().nonnegative().nullable(),
  roomType: roomTypeSchema.nullable(),
  furnishing: furnishingSchema.nullable(),
  genderPreference: genderPreferenceSchema.nullable(),
  amenities: z.array(z.string()).max(12),
  keywords: z.array(z.string()).max(12),
  explanation: z.string().min(1).max(300),
});

export const createListingSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(140),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(2500),
  city: z.string().trim().min(2, "City is required").max(80),
  locality: z.string().trim().min(2, "Locality is required").max(120),
  address_text: z.string().trim().max(250).optional().nullable(),
  rent_monthly: z.number().int().min(500, "Rent must be at least ₹500").max(500000),
  deposit: z.number().int().min(0).max(2000000),
  room_type: roomTypeSchema,
  furnishing: furnishingSchema,
  gender_preference: genderPreferenceSchema,
  amenities: z.array(z.string()).max(24),
  rules: z.array(z.string()).max(24),
  ai_scan_verified: z.literal(true, {
    error: "Please verify the listing details and AI report before publishing.",
  }),
});

export const parseSearchInputSchema = z.object({
  query: z.string().trim().min(1, "Search query cannot be empty").max(300),
});
