import { NextRequest, NextResponse } from "next/server";

import { isAdmin } from "@/lib/is-admin";
import { serverApiFetchBase } from "@/lib/server-api";

const SESSION_COOKIE_NAME = "laravel-session";

const protectedPrefixes = [
  "/dashboard",
  "/applications",
  "/interviews",
  "/profile",
  "/settings",
  "/admin",
] as const;

async function getSessionUser(
  request: NextRequest,
): Promise<{ roles: string[]; redirect_path?: string } | null> {
  try {
    const res = await fetch(`${serverApiFetchBase()}/user`, {
      headers: {
        Cookie: request.headers.get("cookie") ?? "",
        Referer: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      },
      cache: "no-store",
    });

    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

function isProtectedPath(pathname: string): boolean {
  return protectedPrefixes.some((prefix) => pathname.startsWith(prefix));
}

export async function proxy(request: NextRequest) {
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME);
  const { pathname } = request.nextUrl;

  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/register");
  const isProtectedRoute = isProtectedPath(pathname);

  if (isProtectedRoute && !sessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isAuthRoute && sessionCookie) {
    const user = await getSessionUser(request);
    if (user) {
      const destination = isAdmin(user) ? "/admin/dashboard" : "/dashboard";
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  return NextResponse.next();
}

// Keep in sync with protectedPrefixes above (matcher must be static strings).
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/applications/:path*",
    "/interviews/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};