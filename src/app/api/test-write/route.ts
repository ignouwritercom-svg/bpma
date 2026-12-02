import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET: Test-write a small field update and read it back
export async function GET() {
  const result: any = {
    timestamp: new Date().toISOString(),
    step: "starting",
  };

  try {
    // 1. Resolve session
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.json({ error: "NOT_LOGGED_IN — visit this URL while logged in" }, { status: 401 });
    }
    result.session = { userId: session.userId, email: session.email };
    result.step = "session_ok";

    // 2. Resolve application
    const { dbUser, app } = await resolveUserAndApplication(session);
    if (!app) {
      return NextResponse.json({ ...result, error: "NO_APP_FOUND" }, { status: 404 });
    }
    result.appIdBefore = app.id;
    result.statusBefore = app.status;
    result.fatherNameBefore = app.fatherName;
    result.step = "app_found";

    // 3. Attempt direct DB update
    const testValue = `TEST_${Date.now()}`;
    await db.application.update({
      where: { id: app.id },
      data: {
        fatherName: testValue,
        status: "SUBMITTED",
      },
    });
    result.step = "update_sent";

    // 4. Read back immediately
    const refreshed = await db.application.findUnique({
      where: { id: app.id },
      select: { fatherName: true, status: true },
    });
    result.step = "read_back";
    result.fatherNameAfter = refreshed?.fatherName;
    result.statusAfter = refreshed?.status;
    result.writeSuccess = refreshed?.fatherName === testValue;

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { ...result, error: err?.message || String(err), stack: err?.stack?.substring(0, 500) },
      { status: 500 }
    );
  }
}

// DELETE: Reset the test write (restore fatherName to empty, status back to DRAFT)
export async function DELETE() {
  try {
    const session = await getCurrentUserSession();
    if (!session) return NextResponse.json({ error: "NOT_LOGGED_IN" }, { status: 401 });
    const { app } = await resolveUserAndApplication(session);
    if (!app) return NextResponse.json({ error: "NO_APP_FOUND" }, { status: 404 });

    await db.application.update({
      where: { id: app.id },
      data: { fatherName: "", status: "DRAFT" },
    });
    return NextResponse.json({ reset: true, appId: app.id });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
