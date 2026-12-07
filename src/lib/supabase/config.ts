export interface SupabaseConfig {
  url: string;
  key: string;
}

/**
 * Error thrown when Supabase environment variables are missing or still set to placeholders.
 */
export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigError";
  }
}

const PLACEHOLDER_PREFIX_RE = /^(your_|YOUR_|YAHAN_|PASTE_|REPLACE_|<)/i;

function isValidSupabaseUrl(rawUrl: string): boolean {
  if (!rawUrl || PLACEHOLDER_PREFIX_RE.test(rawUrl)) {
    return false;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    // Bare supabase.co is the homepage; project APIs live on <project-ref>.supabase.co.
    if (parsed.hostname === "supabase.co" || parsed.hostname === "www.supabase.co") {
      return false;
    }

    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function isValidSupabaseKey(rawKey: string): boolean {
  return Boolean(rawKey) && !PLACEHOLDER_PREFIX_RE.test(rawKey);
}

/**
 * Reads and validates Supabase public configuration, returning null when unconfigured.
 */
export function getOptionalSupabaseConfig(): SupabaseConfig | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!isValidSupabaseUrl(url) || !isValidSupabaseKey(key)) {
    return null;
  }

  return { url, key };
}

/**
 * Returns validated Supabase public configuration or throws a descriptive SupabaseConfigError.
 */
export function getSupabaseConfig(): SupabaseConfig {
  const config = getOptionalSupabaseConfig();
  if (!config) {
    throw new SupabaseConfigError(
      "Supabase URL ya API key roommate-ai/.env.local mein abhi set nahi hai. Apna Project URL aur Publishable/Anon key paste karke dev server restart karein."
    );
  }
  return config;
}

/**
 * Normalizes Supabase auth and config errors into actionable messages for auth forms.
 */
export function formatSupabaseAuthError(error: unknown, fallback: string): string {
  if (error instanceof SupabaseConfigError) {
    return error.message;
  }

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String((error as { message: unknown }).message)
        : "";

  if (/invalid api key/i.test(message)) {
    return "Supabase API key invalid hai. roommate-ai/.env.local mein NEXT_PUBLIC_SUPABASE_URL aur NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY check karke dev server restart karein.";
  }

  return message || fallback;
}
