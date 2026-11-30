import { NextResponse } from "next/server";
import { jwtVerify } from "jose/jwt/verify";

const JWT_SECRET = process.env.JWT_SECRET || "supersecretstitchcraftkey_change_in_production_min_32_chars";
const secret = new TextEncoder().encode(JWT_SECRET);

async function decodeToken(token) {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload; // { id, role, iat, exp }
  } catch {
    return null;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  const isAuthRoute =
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password");

  const isAdminRoute = pathname.startsWith("/admin");

  // Shared routes: accessible by any authenticated user (admin or customer)
  const isSharedRoute =
    pathname.startsWith("/notifications") ||
    pathname.startsWith("/profile");

  const isCustomerRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/my-measurements") ||
    pathname.startsWith("/fabrics") ||
    pathname.startsWith("/my-fabrics") ||
    pathname.startsWith("/my-bookings") ||
    pathname.startsWith("/book-stitch") ||
    pathname.startsWith("/my-trials") ||
    pathname.startsWith("/schedule-trial") ||
    pathname.startsWith("/my-orders") ||
    pathname.startsWith("/my-payments") ||
    pathname.startsWith("/make-payment");

  const isProtectedRoute = isAdminRoute || isCustomerRoute || isSharedRoute;

  // No token → redirect to login for protected routes
  if (isProtectedRoute && !token) {
    const url = new URL("/login", request.url);
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  // Already logged in → redirect away from auth pages to correct dashboard
  if (isAuthRoute && token) {
    const payload = await decodeToken(token);
    if (payload && payload.id) {
      const isManager = payload.role === "admin" || payload.role === "tailor";
      const dest = isManager ? "/admin" : "/dashboard";
      return NextResponse.redirect(new URL(dest, request.url));
    }
    // Invalid/expired token on auth route — clear it so it doesn't linger
    const res = NextResponse.next();
    res.cookies.delete("token");
    return res;
  }

  // Logged in and hitting a protected route — enforce role boundaries
  if (isProtectedRoute && token) {
    const payload = await decodeToken(token);

    // Invalid/expired token → clear cookie and redirect to login
    if (!payload || !payload.id) {
      const url = new URL("/login", request.url);
      url.searchParams.set("from", pathname);
      const res = NextResponse.redirect(url);
      res.cookies.delete("token");
      return res;
    }

    const isManager = payload.role === "admin" || payload.role === "tailor";

    // Manager (Admin or Tailor) trying to access customer-only routes → redirect to /admin
    // Shared routes (/profile, /notifications) are allowed for all roles
    if (isCustomerRoute && !isSharedRoute && isManager) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    // Customer trying to access management routes → redirect to /dashboard
    if (isAdminRoute && !isManager) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/my-measurements/:path*",
    "/fabrics/:path*",
    "/my-fabrics/:path*",
    "/my-bookings/:path*",
    "/book-stitch/:path*",
    "/my-trials/:path*",
    "/schedule-trial/:path*",
    "/my-orders/:path*",
    "/my-payments/:path*",
    "/make-payment/:path*",
    "/notifications/:path*",
    "/notifications",
    "/profile",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password/:path*",
  ],
};
