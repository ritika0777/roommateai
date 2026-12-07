"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

interface OwnerRoomActionsProps {
  listingId: string;
  isAvailable: boolean;
}

export function OwnerRoomActions({ listingId, isAvailable }: OwnerRoomActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggleAvailability() {
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase
        .from("listings")
        .update({ status: isAvailable ? "rented" : "active" })
        .eq("id", listingId);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function deleteListing() {
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase.from("listings").delete().eq("id", listingId);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={toggleAvailability}
      >
        {isAvailable ? (
          <>
            <EyeOff className="h-3.5 w-3.5" />
            Mark Rented
          </>
        ) : (
          <>
            <Eye className="h-3.5 w-3.5" />
            Mark Available
          </>
        )}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={deleteListing}
        aria-label="Delete listing"
        className="text-red-600 hover:bg-red-50 hover:text-red-700"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
