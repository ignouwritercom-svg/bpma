import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextRequest, NextFetchEvent } from "next/server";

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/admin(.*)',
  '/partner(.*)'
]);

let clerkMiddlewareHandler: any = null;

function getClerkMiddlewareHandler() {
  if (!clerkMiddlewareHandler) {
    clerkMiddlewareHandler = clerkMiddleware(async (auth, req) => {
      const url = req.nextUrl.clone();

      // Redirect Clerk default routes to our custom /login and /register pages
      if (url.pathname.startsWith("/sign-in")) {
        url.pathname = "/login";
        return NextResponse.redirect(url);
      }
      if (url.pathname.startsWith("/sign-up")) {
        url.pathname = "/register";
        return NextResponse.redirect(url);
      }

      if (isProtectedRoute(req)) {
        await auth.protect();
      }
    });
  }
  return clerkMiddlewareHandler;
}

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;

  if (!publishableKey || !secretKey || process.env.USE_MOCK_DB === "true") {
    console.warn("Clerk environment variables are missing or USE_MOCK_DB is true. Bypassing clerkMiddleware.");
    return NextResponse.next();
  }

  try {
    const handler = getClerkMiddlewareHandler();
    return handler(req, event);
  } catch (error) {
    console.error("Failed to run clerkMiddleware:", error);
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
