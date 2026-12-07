import Link from "next/link";
import { CheckCircle2, MapPin, Sparkles } from "lucide-react";
import {
  FURNISHING_LABELS,
  GENDER_PREFERENCE_LABELS,
  ROOM_TYPE_LABELS,
  formatINR,
  type Listing,
} from "@/types/room";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface RoomCardProps {
  listing: Listing;
}

export function RoomCard({ listing }: RoomCardProps) {
  return (
    <Link href={`/rooms/${listing.id}`} className="group block h-full">
      <Card className="flex h-full flex-col justify-between transition-all group-hover:border-indigo-300 group-hover:shadow-md">
        <CardHeader className="space-y-2 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge>{ROOM_TYPE_LABELS[listing.room_type]}</Badge>
              <Badge>{FURNISHING_LABELS[listing.furnishing]}</Badge>
              {listing.gender_preference && listing.gender_preference !== "any" && (
                <Badge>{GENDER_PREFERENCE_LABELS[listing.gender_preference]}</Badge>
              )}
            </div>
            {listing.ai_scan_report && (
              <Badge variant="ai">
                <Sparkles className="h-3 w-3" />
                AI Report
              </Badge>
            )}
          </div>

          <CardTitle className="line-clamp-2 text-base group-hover:text-indigo-600">
            {listing.title}
          </CardTitle>

          <p className="flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {listing.locality}, {listing.city}
            </span>
          </p>
        </CardHeader>

        <CardContent className="space-y-3 pt-0">
          <p className="line-clamp-2 text-xs text-slate-600">{listing.description}</p>

          {listing.amenities && listing.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {listing.amenities.slice(0, 3).map((amenity) => (
                <span
                  key={amenity}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                >
                  {amenity}
                </span>
              ))}
              {listing.amenities.length > 3 && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                  +{listing.amenities.length - 3}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <div>
              <p className="text-lg font-bold text-slate-900">
                {formatINR(listing.rent_monthly)}
                <span className="text-xs font-normal text-slate-500">/mo</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Deposit {formatINR(listing.deposit)}
              </p>
            </div>

            {listing.ai_scan_verified && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
