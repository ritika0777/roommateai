"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, Loader2, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  formatSupabaseAuthError,
  getOptionalSupabaseConfig,
} from "@/lib/supabase/config";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/room";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export function RegisterForm() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("tenant");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const isSupabaseConfigured = Boolean(getOptionalSupabaseConfig());

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim() || null,
            role,
          },
        },
      });

      if (signUpError) {
        setError(formatSupabaseAuthError(signUpError, "Could not create account."));
        return;
      }

      if (data.session && data.user) {
        // Best-effort profile sync in case no auth trigger is installed yet.
        await supabase.from("profiles").upsert(
          {
            id: data.user.id,
            full_name: fullName.trim(),
            phone: phone.trim() || null,
            role,
          },
          { onConflict: "id" }
        );

        router.push(role === "owner" ? "/owner" : "/tenant");
        router.refresh();
        return;
      }

      setConfirmationSent(true);
    } catch (err) {
      setError(
        formatSupabaseAuthError(err, "Could not create account. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  }

  if (confirmationSent) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4 p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h2 className="text-xl font-bold text-slate-900">Check your inbox</h2>
          <p className="text-sm text-slate-600">
            We sent a verification link to <span className="font-medium text-slate-900">{email}</span>.
            Confirm your email address and then log in to access your {role} dashboard.
          </p>
          <Link href="/login" className="block">
            <Button className="w-full">Go to Log in</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold text-slate-900">
          Create your account
        </CardTitle>
        <p className="text-sm text-slate-600">
          Connect directly with zero brokerage fees.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isSupabaseConfigured && !error && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
            >
              Setup pending: <code className="font-mono text-xs">roommate-ai/.env.local</code> mein
              apna Supabase Project URL aur API key paste karke dev server restart karein.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">
              I am joining as
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("tenant")}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors",
                  role === "tenant"
                    ? "border-indigo-600 bg-indigo-50/70 text-indigo-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                <UserRound className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-semibold">Tenant</span>
                <span className="text-xs text-slate-500">Find a room</span>
              </button>

              <button
                type="button"
                onClick={() => setRole("owner")}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors",
                  role === "owner"
                    ? "border-indigo-600 bg-indigo-50/70 text-indigo-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                <Building2 className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-semibold">Room Owner</span>
                <span className="text-xs text-slate-500">List a room</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
              Full name
            </label>
            <input
              id="fullName"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Sharma"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
              Phone number <span className="text-xs text-slate-400">(optional)</span>
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              `Create ${role === "owner" ? "Owner" : "Tenant"} Account`
            )}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-medium text-indigo-600 hover:underline">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
