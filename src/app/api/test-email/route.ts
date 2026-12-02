import { NextRequest, NextResponse } from "next/server";
import { sendWelcomeEmail, useMockEmail } from "@/lib/email";

/**
 * GET /api/test-email?to=you@example.com
 *
 * Sends a test BPMA welcome email via Resend and returns the result.
 * Remove or gate this route behind admin auth before going to production.
 */
export async function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to");

  if (!to || !to.includes("@")) {
    return NextResponse.json(
      { error: "Provide a valid ?to=email@address.com query param" },
      { status: 400 }
    );
  }

  const isMock = useMockEmail();

  try {
    const result = await sendWelcomeEmail(to, {
      name: "Test User",
      passwordMobile: "9999999999",
      refId: "BPMA-TEST-001",
    });

    return NextResponse.json({
      mode: isMock ? "mock (email saved to /emails_sent/)" : "live (sent via Resend)",
      to,
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
