"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

const CONSENT_EVENT = "roommate-cookie-consent-change";

function subscribe(callback: () => void) {
    window.addEventListener("storage", callback);
    window.addEventListener(CONSENT_EVENT, callback);
    return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener(CONSENT_EVENT, callback);
    };
}

function getConsentSnapshot() {
    return Boolean(localStorage.getItem("roommate_cookie_consent"));
}

function getServerSnapshot() {
    return true;
}

export function CookieBanner() {
    const hasConsent = useSyncExternalStore(
        subscribe,
        getConsentSnapshot,
        getServerSnapshot
    );

    if (hasConsent) return null;

    function respond(choice: "accepted" | "essential") {
        localStorage.setItem("roommate_cookie_consent", choice);
        window.dispatchEvent(new Event(CONSENT_EVENT));
    }

    return (
        <div className="fixed bottom-16 left-4 right-4 z-50 mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-4 shadow-lg md:bottom-4">
            <p className="text-xs text-slate-600">
                We use essential cookies for authentication and basic analytics to improve RoomMate AI.{" "}
                <Link href="/privacy" className="font-medium text-indigo-600 underline">Privacy Policy</Link>
            </p>
            <div className="mt-3 flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => respond("essential")}>Essential Only</Button>
                <Button size="sm" onClick={() => respond("accepted")}>Accept</Button>
            </div>
        </div>
    );
}