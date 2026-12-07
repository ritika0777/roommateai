import { NextResponse } from "next/server";
import { parseRoomSearchQuery } from "@/lib/ai/gemini";
import { parseSearchInputSchema } from "@/lib/validators/room";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = parseSearchInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid search query." },
        { status: 400 }
      );
    }

    const filters = await parseRoomSearchQuery(parsed.data.query);
    return NextResponse.json({ filters });
  } catch {
    return NextResponse.json(
      { error: "Failed to parse search query." },
      { status: 500 }
    );
  }
}
