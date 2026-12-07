import Link from "next/link";

export function Footer() {
    return (
        <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-slate-600 sm:grid-cols-3 sm:px-6">
                <div>
                    <p className="font-semibold text-slate-900">RoomMate AI</p>
                    <p className="mt-1 text-xs text-slate-500">
                        Direct owner-to-tenant room rentals with zero brokerage.
                    </p>
                </div>

                <div>
                    <p className="font-semibold text-slate-900">Contact</p>
                    <address className="mt-1 not-italic text-xs text-slate-500">
                        RoomMate AI Technologies<br />
                        Scheme No. 54, Vijay Nagar, Indore, MP 452010, India<br />
                        Email: support@roommateai.in
                    </address>
                </div>

                <div className="flex flex-col gap-1.5 text-xs sm:items-end">
                    <Link href="/privacy" className="hover:text-slate-900 hover:underline">Privacy Policy</Link>
                    <Link href="/terms" className="hover:text-slate-900 hover:underline">Terms of Service</Link>
                    <Link href="/rooms" className="hover:text-slate-900 hover:underline">Browse Rooms</Link>
                </div>
            </div>
        </footer>
    );
}