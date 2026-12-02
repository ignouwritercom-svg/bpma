import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const start = Date.now();
    // Use raw query to bypass any caching or circuit breaker logic
    await prisma.$queryRaw`SELECT 1`;
    const duration = Date.now() - start;

    return NextResponse.json({
      status: "alive",
      database: "connected",
      latencyMs: duration,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error("[heartbeat] Database connection error:", err);
    return NextResponse.json({
      status: "error",
      database: "disconnected",
      error: err?.message || String(err),
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
