import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The room or page you are looking for may have been rented out or moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/"><Button>Go Home</Button></Link>
        <Link href="/rooms"><Button variant="outline">Browse Rooms</Button></Link>
      </div>
    </main>
  );
}