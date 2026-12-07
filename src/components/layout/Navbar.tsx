"use client";

import { useState } from "react";
import Link from "next/link";
import { Home, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function Navbar() {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                        <Home className="h-4 w-4" />
                    </div>
                    <span className="text-lg tracking-tight">RoomMate AI</span>
                </Link>

                <nav className="hidden items-center gap-6 md:flex">
                    <Link href="/rooms" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                        Find Rooms
                    </Link>
                    <Link href="/owner" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                        List a Room
                    </Link>
                    <div className="flex items-center gap-2">
                        <Link href="/login">
                            <Button variant="ghost" size="sm">Log in</Button>
                        </Link>
                        <Link href="/register">
                            <Button size="sm">Get Started</Button>
                        </Link>
                    </div>
                </nav>

                <button
                    type="button"
                    aria-label="Toggle menu"
                    onClick={() => setMobileOpen(!mobileOpen)}
                    className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
                >
                    {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
            </div>

            {mobileOpen && (
                <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
                    <div className="flex flex-col gap-3">
                        <Link href="/rooms" className="text-sm font-medium text-slate-700" onClick={() => setMobileOpen(false)}>
                            Find Rooms
                        </Link>
                        <Link href="/owner" className="text-sm font-medium text-slate-700" onClick={() => setMobileOpen(false)}>
                            List a Room
                        </Link>
                        <hr className="border-slate-200" />
                        <div className="flex gap-2">
                            <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                                <Button variant="outline" className="w-full">Log in</Button>
                            </Link>
                            <Link href="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                                <Button className="w-full">Get Started</Button>
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}