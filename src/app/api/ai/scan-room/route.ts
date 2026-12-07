import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { scanRoomVideoWithGemini } from "@/lib/ai/gemini";

const MAX_FILE_SIZE_BYTES = 40 * 1024 * 1024; // 40 MB
const ALLOWED_MIME_PREFIXES = ["video/", "image/"];

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in as a room owner to scan a walkthrough video." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const fileEntry = formData.get("video");
    const notesEntry = formData.get("notes");

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Missing walkthrough video file under field 'video'." },
        { status: 400 }
      );
    }

    if (fileEntry.size === 0) {
      return NextResponse.json(
        { error: "Uploaded file is empty." },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Video file exceeds the 40 MB limit. Please upload a shorter clip." },
        { status: 413 }
      );
    }

    const mimeType = fileEntry.type || "video/mp4";
    if (!ALLOWED_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix))) {
      return NextResponse.json(
        { error: `Unsupported file type (${mimeType}). Upload MP4, WebM, MOV, or a room image.` },
        { status: 400 }
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const notes = typeof notesEntry === "string" ? notesEntry.trim() : undefined;

    const report = await scanRoomVideoWithGemini({
      buffer,
      mimeType,
      notes,
    });

    return NextResponse.json({ report });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze walkthrough video.";
    const status = message.includes("GEMINI_API_KEY") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
