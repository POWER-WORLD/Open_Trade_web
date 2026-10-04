import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const ROLE_COOKIE = "openatrade_role";
const SESSION_COOKIE = "openatrade_session";

function dashboardForRole(role: string | undefined) {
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

  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const isAuthenticated = Boolean(role && token);

  if (pathname === "/login" || pathname === "/register" || pathname === "/track") {
    if (isAuthenticated) {
      const url = request.nextUrl.clone();
      url.pathname = dashboardForRole(role);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/delivery")) {
    if (!isAuthenticated || role !== "delivery-agent") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("denied", "1");
      return NextResponse.redirect(url);
    }
  }

  if (pathname.startsWith("/executor")) {
    if (!isAuthenticated || role !== "service-executor") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("denied", "1");
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/delivery/:path*", "/executor/:path*", "/login", "/register", "/track"]
};
