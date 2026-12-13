import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { detectPortalRole } from "@/lib/domain";

const ROLE_COOKIE = "openatrade_role";
const SESSION_COOKIE = "openatrade_session";
const PASSWORD_CHANGE_COOKIE = "openatrade_must_change_password";

function dashboardForRole(role: string | undefined): string {
  if (role === "delivery-agent") {
    return "/delivery/dashboard";
  }
  if (role === "service-executor") {
    return "/executor/dashboard";
  }
  return "/login";
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.hostname;

  const detectedRole = detectPortalRole(host, request.nextUrl.searchParams);

  // Read cookies for session
  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const mustChangePassword = request.cookies.get(PASSWORD_CHANGE_COOKIE)?.value === "1";
  const isAuthenticated = Boolean(role && token);

  // Set request headers for downstream server components
  const requestHeaders = new Headers(request.headers);
  if (detectedRole) {
    requestHeaders.set("x-portal-role", detectedRole);
  }
  requestHeaders.set("x-portal-host", host);

  // 0. Forced first-time password update gate
  if (pathname === "/update-password") {
    if (!isAuthenticated) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    if (!mustChangePassword) {
      const url = request.nextUrl.clone();
      url.pathname = dashboardForRole(role);
      return NextResponse.redirect(url);
    }
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  if (isAuthenticated && mustChangePassword) {
    const url = request.nextUrl.clone();
    url.pathname = "/update-password";
    return NextResponse.redirect(url);
  }

  // 1. Root page ("/") routing
  if (pathname === "/") {
    if (isAuthenticated) {
      const url = request.nextUrl.clone();
      url.pathname = dashboardForRole(role);
      return NextResponse.redirect(url);
    }

    // Direct root access on role-specific domains: rewrite to tailored login
    if (detectedRole === "service-executor") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("portal", "service-executor");
      return NextResponse.rewrite(url, {
        request: {
          headers: requestHeaders,
        },
      });
    }

    if (detectedRole === "delivery-agent") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("portal", "delivery-agent");
      return NextResponse.rewrite(url, {
        request: {
          headers: requestHeaders,
        },
      });
    }

    // Default redirect to /login on generic domains
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // 2. Auth entry pages (/login, /register, /track)
  if (
    pathname === "/login" ||
    pathname === "/login/delivery" ||
    pathname === "/login/executor" ||
    pathname === "/register" ||
    pathname === "/track"
  ) {
    if (isAuthenticated) {
      const url = request.nextUrl.clone();
      url.pathname = dashboardForRole(role);
      return NextResponse.redirect(url);
    }

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // 3. Delivery Agent Dashboard protection
  if (pathname.startsWith("/delivery")) {
    if (!isAuthenticated || role !== "delivery-agent") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("portal", "delivery-agent");
      url.searchParams.set("denied", "1");
      return NextResponse.redirect(url);
    }
  }

  // 4. Service Executor Dashboard protection
  if (pathname.startsWith("/executor")) {
    if (!isAuthenticated || role !== "service-executor") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("portal", "service-executor");
      url.searchParams.set("denied", "1");
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/login/:path*",
    "/update-password",
    "/register",
    "/track",
    "/delivery/:path*",
    "/executor/:path*",
  ],
};
