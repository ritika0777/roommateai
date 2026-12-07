import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  parsedSearchFiltersSchema,
  roomScanReportSchema,
} from "@/lib/validators/room";
import type { ParsedSearchFilters, RoomScanReport } from "@/types/room";

const GEMINI_MODEL = "gemini-2.5-flash";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({ apiKey });
}

const roomScanSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    suggestedTitle: {
      type: Type.STRING,
      description: "Concise rental listing title based on observed room attributes.",
    },
    roomType: {
      type: Type.STRING,
      format: "enum",
      enum: ["single", "shared", "1rk", "1bhk", "pg"],
    },
    furnishing: {
      type: Type.STRING,
      format: "enum",
      enum: ["unfurnished", "semi", "fully"],
    },
    lighting: {
      type: Type.STRING,
      format: "enum",
      enum: ["natural_bright", "moderate", "dim"],
    },
    cleanlinessRating: {
      type: Type.NUMBER,
      description: "Cleanliness and upkeep score from 1 (poor) to 5 (very clean).",
    },
    estimatedSizeSqft: {
      type: Type.INTEGER,
      nullable: true,
      description: "Rough visual floor area estimate in square feet, or null if unclear.",
    },
    detectedItems: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Furniture, fixtures, and appliances visibly present in the video.",
    },
    suggestedAmenities: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Amenities inferred from visible fixtures, e.g. AC, Wardrobe, Study Table, Attached Bathroom, Balcony, Bed & Mattress, Geyser.",
    },
    conditionNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Neutral observations about wall paint, ventilation, windows, or wear.",
    },
    summary: {
      type: Type.STRING,
      description: "Two to three sentence objective walkthrough summary for tenants.",
    },
    suggestedMonthlyRentInr: {
      type: Type.INTEGER,
      nullable: true,
      description: "Optional indicative monthly rent in INR based on room quality, or null.",
    },
  },
  required: [
    "suggestedTitle",
    "roomType",
    "furnishing",
    "lighting",
    "cleanlinessRating",
    "estimatedSizeSqft",
    "detectedItems",
    "suggestedAmenities",
    "conditionNotes",
    "summary",
    "suggestedMonthlyRentInr",
  ],
};

const searchParseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    locality: {
      type: Type.STRING,
      nullable: true,
      description: "Neighborhood, area, or landmark mentioned in the query (e.g. Vijay Nagar).",
    },
    city: {
      type: Type.STRING,
      nullable: true,
      description: "City name if explicitly mentioned, otherwise null.",
    },
    maxRent: {
      type: Type.INTEGER,
      nullable: true,
      description: "Maximum monthly rent in INR if mentioned (e.g. under 6000 -> 6000).",
    },
    minRent: {
      type: Type.INTEGER,
      nullable: true,
      description: "Minimum monthly rent in INR if mentioned, otherwise null.",
    },
    roomType: {
      type: Type.STRING,
      format: "enum",
      enum: ["single", "shared", "1rk", "1bhk", "pg"],
      nullable: true,
    },
    furnishing: {
      type: Type.STRING,
      format: "enum",
      enum: ["unfurnished", "semi", "fully"],
      nullable: true,
    },
    genderPreference: {
      type: Type.STRING,
      format: "enum",
      enum: ["any", "male", "female"],
      nullable: true,
    },
    amenities: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Requested amenities such as AC, Wi-Fi, Attached Bathroom, Parking, Balcony.",
    },
    keywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Remaining relevant search terms that do not map to structured filters.",
    },
    explanation: {
      type: Type.STRING,
      description: "Short plain-English summary of the extracted filters.",
    },
  },
  required: [
    "locality",
    "city",
    "maxRent",
    "minRent",
    "roomType",
    "furnishing",
    "genderPreference",
    "amenities",
    "keywords",
    "explanation",
  ],
};

async function waitForFileActive(ai: GoogleGenAI, fileName: string) {
  const maxAttempts = 40;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const file = await ai.files.get({ name: fileName });
    if (file.state === "ACTIVE") {
      return file;
    }
    if (file.state === "FAILED") {
      throw new Error("Gemini failed to process the uploaded walkthrough video.");
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("Timed out while waiting for Gemini to process the walkthrough video.");
}

/**
 * Analyzes a room walkthrough video (or fallback photo) using Gemini and returns a validated structured report.
 */
export async function scanRoomVideoWithGemini(params: {
  buffer: Buffer;
  mimeType: string;
  notes?: string;
}): Promise<RoomScanReport> {
  const ai = getGeminiClient();
  const blob = new Blob([new Uint8Array(params.buffer)], { type: params.mimeType });
  const uploaded = await ai.files.upload({
    file: blob,
    config: { mimeType: params.mimeType },
  });

  try {
    if (!uploaded.name) {
      throw new Error("File upload to Gemini did not return a file identifier.");
    }

    const activeFile = await waitForFileActive(ai, uploaded.name);
    if (!activeFile.uri) {
      throw new Error("Uploaded Gemini file is missing a URI.");
    }

    const prompt = [
      "You are an objective property inspection assistant for RoomMate AI.",
      "Inspect the uploaded room walkthrough media carefully and report ONLY what is visibly observable.",
      "Do not invent unseen amenities like Wi-Fi unless a router is clearly visible, and do not exaggerate room condition.",
      "For roomType use one of: single, shared, 1rk, 1bhk, pg.",
      "For furnishing use one of: unfurnished, semi, fully.",
      params.notes ? `Owner context notes: ${params.notes}` : null,
      "Return a structured JSON object strictly matching the provided schema.",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          fileData: {
            fileUri: activeFile.uri,
            mimeType: activeFile.mimeType ?? params.mimeType,
          },
        },
        { text: prompt },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: roomScanSchema,
        temperature: 0.2,
      },
    });

    if (!response.text) {
      throw new Error("Gemini returned an empty response for the room scan.");
    }

    const parsed = JSON.parse(response.text);
    return roomScanReportSchema.parse({
      ...parsed,
      disclaimer:
        "AI-generated from uploaded walkthrough video frames; requires owner review and confirmation.",
    });
  } finally {
    if (uploaded.name) {
      await ai.files.delete({ name: uploaded.name }).catch(() => undefined);
    }
  }
}

/**
 * Deterministic fallback parser when Gemini is unavailable or rate-limited.
 */
export function fallbackParseSearchQuery(rawQuery: string): ParsedSearchFilters {
  const q = rawQuery.trim();
  const lower = q.toLowerCase();

  let maxRent: number | null = null;
  const maxMatch = lower.match(
    /(?:under|below|max|upto|up to|less than|<)\s*(?:rs\.?|inr|₹)?\s*(\d{3,6})/
  );
  if (maxMatch) {
    maxRent = Number.parseInt(maxMatch[1], 10);
  }

  let minRent: number | null = null;
  const minMatch = lower.match(
    /(?:above|over|min|at least|>)\s*(?:rs\.?|inr|₹)?\s*(\d{3,6})/
  );
  if (minMatch) {
    minRent = Number.parseInt(minMatch[1], 10);
  }

  let roomType: ParsedSearchFilters["roomType"] = null;
  if (/\bsingle\b/.test(lower)) roomType = "single";
  else if (/\bshared|sharing|twin\b/.test(lower)) roomType = "shared";
  else if (/\b1\s*rk|1rk\b/.test(lower)) roomType = "1rk";
  else if (/\b1\s*bhk|1bhk\b/.test(lower)) roomType = "1bhk";
  else if (/\bpg|hostel|paying guest\b/.test(lower)) roomType = "pg";

  let furnishing: ParsedSearchFilters["furnishing"] = null;
  if (/\bsemi[\s-]*furnished|\bsemi\b/.test(lower)) furnishing = "semi";
  else if (/\bunfurnished\b/.test(lower)) furnishing = "unfurnished";
  else if (/\bfully[\s-]*furnished|\bfurnished\b/.test(lower)) furnishing = "fully";

  let genderPreference: ParsedSearchFilters["genderPreference"] = null;
  if (/\bfemale|girls?|women\b/.test(lower)) genderPreference = "female";
  else if (/\bmale|boys?|men\b/.test(lower)) genderPreference = "male";

  const localityMatch = q.match(
    /\b(?:near|in|at|around)\s+([a-zA-Z0-9\s]{2,40}?)(?=\s+(?:under|below|above|for|with|max|min)\b|$)/i
  );
  const locality = localityMatch ? localityMatch[1].trim() : null;

  const amenities: string[] = [];
  if (/\bac\b|air condition/i.test(q)) amenities.push("AC");
  if (/wi-?fi|internet/i.test(q)) amenities.push("Wi-Fi");
  if (/attached\s*bath/i.test(q)) amenities.push("Attached Bathroom");
  if (/balcony/i.test(q)) amenities.push("Balcony");
  if (/parking/i.test(q)) amenities.push("Parking");

  const summaryParts: string[] = [];
  if (roomType) summaryParts.push(roomType.toUpperCase());
  if (furnishing) summaryParts.push(furnishing);
  if (locality) summaryParts.push(`near ${locality}`);
  if (maxRent) summaryParts.push(`under ₹${maxRent.toLocaleString("en-IN")}`);

  return {
    locality,
    city: null,
    maxRent,
    minRent,
    roomType,
    furnishing,
    genderPreference,
    amenities,
    keywords:
      locality || roomType || furnishing || maxRent
        ? []
        : q.split(/\s+/).filter(Boolean).slice(0, 5),
    explanation:
      summaryParts.length > 0
        ? `Showing ${summaryParts.join(" • ")}`
        : `Searching listings matching "${q}"`,
  };
}

/**
 * Parses a natural-language room search query into structured filters via Gemini,
 * falling back cleanly to deterministic parsing if the API call fails.
 */
export async function parseRoomSearchQuery(rawQuery: string): Promise<ParsedSearchFilters> {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return fallbackParseSearchQuery("");
  }

  if (!process.env.GEMINI_API_KEY) {
    return fallbackParseSearchQuery(trimmed);
  }

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Convert this Indian rental room search query into structured search filters:\n"${trimmed}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: searchParseSchema,
        temperature: 0.1,
      },
    });

    if (!response.text) {
      return fallbackParseSearchQuery(trimmed);
    }

    const parsed = JSON.parse(response.text);
    return parsedSearchFiltersSchema.parse(parsed);
  } catch {
    return fallbackParseSearchQuery(trimmed);
  }
}
