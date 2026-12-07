import Link from "next/link";
import { Search, Video, ShieldCheck, MessageSquare } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section with Above-the-Fold CTA */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="ai" className="mb-4">
                Zero Brokerage • Direct Owner Connect
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Find your next room with transparent AI-assisted listings
              </h1>
              <p className="mt-4 text-base text-slate-600 sm:text-lg">
                Connect directly with room owners, review structured room walkthrough reports,
                and manage your rental agreements in one secure place.
              </p>

              <form
                action="/rooms"
                method="GET"
                className="mx-auto mt-8 flex max-w-xl flex-col gap-2 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    name="q"
                    type="text"
                    placeholder="Try: Single furnished room near Vijay Nagar under 6000"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <Button type="submit" size="lg" className="h-11">
                  Search Rooms
                </Button>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link href="/register">
                  <Button variant="outline">List Your Room Free</Button>
                </Link>
                <Link href="/rooms">
                  <Button variant="ghost">Browse All Rooms</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Video className="mb-2 h-6 w-6 text-indigo-600" />
                <CardTitle>AI Room Scanner</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                Owners upload a quick walkthrough video to generate a structured feature report—always
                reviewed and confirmed by the owner before publishing.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <MessageSquare className="mb-2 h-6 w-6 text-indigo-600" />
                <CardTitle>Direct Owner Chat</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                Message room owners directly in real time without middlemen, broker fees,
                or hidden commissions.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <ShieldCheck className="mb-2 h-6 w-6 text-indigo-600" />
                <CardTitle>Digital Rental Agreements</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                Generate, review, and store rental agreement PDFs in private cloud storage
                accessible only to you and your landlord.
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}