"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function StickyMobileCTA() {
  const pathname = usePathname();
  if (pathname.startsWith("/owner") || pathname.startsWith("/chat")) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-slate-200 bg-white/95 p-3 backdrop-blur md:hidden">
      <Link href="/rooms" className="flex-1">
        <Button className="w-full" size="sm">Find Rooms</Button>
      </Link>
      <Link href="/register" className="flex-1">
        <Button variant="outline" className="w-full" size="sm">List a Room</Button>
      </Link>
    </div>
  );
}