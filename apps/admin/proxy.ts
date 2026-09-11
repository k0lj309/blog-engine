import { NextResponse, type NextRequest } from "next/server";

/**
 * Cheap first line of defence: no session cookie, no admin page. The real
 * check (session lookup in the DB) is requireUser() in every page and action.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("blog_admin_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|setup|_next/|favicon).*)"],
};
