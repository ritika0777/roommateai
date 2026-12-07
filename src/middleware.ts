import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getOptionalSupabaseConfig } from "@/lib/supabase/config";

const PROTECTED_PREFIXES = ["/owner", "/tenant", "/chat", "/documents", "/profile"];
const AUTH_ROUTES = ["/login", "/register"];

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAuthRoute(pathname: string) {
  return AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function resolveDashboardPath(role: unknown): "/owner" | "/tenant" {
  return role === "owner" ? "/owner" : "/tenant";
}

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabaseConfig = getOptionalSupabaseConfig();
  if (!supabaseConfig) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh the auth session and validate user identity with Supabase Auth.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (!user && isProtectedPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    const role = user.user_metadata?.role;
    const dashboardPath = resolveDashboardPath(role);

    if (isAuthRoute(pathname)) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = dashboardPath;
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }

    if (
      role === "tenant" &&
      (pathname === "/owner" || pathname.startsWith("/owner/"))
    ) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = "/tenant";
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }

    if (
      role === "owner" &&
      (pathname === "/tenant" || pathname.startsWith("/tenant/"))
    ) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = "/owner";
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
