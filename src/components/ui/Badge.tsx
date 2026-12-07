import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: "default" | "verified" | "ai" | "warning";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
    const variants = {
        default: "bg-slate-100 text-slate-700 border-slate-200",
        verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
        ai: "bg-indigo-50 text-indigo-700 border-indigo-200",
        warning: "bg-amber-50 text-amber-800 border-amber-200",
    };

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                variants[variant],
                className
            )}
            {...props}
        />
    );
}