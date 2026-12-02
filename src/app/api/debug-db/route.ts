import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const result: any = {
    timestamp: new Date().toISOString(),
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? "SET" : "MISSING",
    databaseUrl: process.env.DATABASE_URL
      ? "SET"
      : "MISSING",
    useMock: process.env.USE_MOCK_DB || "false",
  };

  // Test DB connection
  try {
    const userCount = await db.user.count();
    const appCount = await db.application.count();
    result.dbStatus = "CONNECTED";
    result.userCount = userCount;
    result.applicationCount = appCount;
  } catch (err: any) {
    result.dbStatus = "FAILED";
    result.dbError = err?.message || String(err);
  }

  // Show all applications and their statuses
  try {
    const allApps = await db.application.findMany({
      select: {
        id: true,
        fullName: true,
        status: true,
        fatherName: true,
        university: true,
        qualification: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 10,
    });
    result.recentApplications = allApps;
  } catch (err: any) {
    result.applicationsError = err?.message;
  }

  // Test session resolution
  try {
    const session = await getCurrentUserSession();
    if (session) {
      result.session = {
        userId: session.userId,
        email: session.email,
        name: session.name,
        role: session.role,
        refId: session.refId,
      };
      const { dbUser, app } = await resolveUserAndApplication(session);
      result.resolvedUser = dbUser
        ? { id: dbUser.id, email: dbUser.email, name: dbUser.name, clerkId: dbUser.clerkId }
        : null;
      result.resolvedApp = app
        ? { id: app.id, status: app.status, fatherName: app.fatherName, university: app.university }
        : null;
    } else {
      result.session = "NOT_LOGGED_IN";
    }
  } catch (err: any) {
    result.sessionError = err?.message;
  }

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
    status: 200,
  });
}
