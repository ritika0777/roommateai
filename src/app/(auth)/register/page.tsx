import { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Register",
  description: "Create a free owner or tenant account on RoomMate AI.",
};

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense
          fallback={
            <div className="h-[32rem] w-full max-w-md animate-pulse rounded-xl border border-slate-200 bg-white" />
          }
        >
          <RegisterForm />
        </Suspense>
      </main>
    </div>
  );
}
