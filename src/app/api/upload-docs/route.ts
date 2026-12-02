import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { saveUploadLocally } from "@/app/actions";

export const dynamic = "force-dynamic";
// Increase body size limit for file uploads (base64 encoded docs)
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized — please log in" }, { status: 401 });
    }

    const { app } = await resolveUserAndApplication(session);
    if (!app) {
      return NextResponse.json({ error: "Application not found. Please refresh." }, { status: 404 });
    }

    const data = await req.json();
    const { photo, degree, marksheet, idProof, marksheet10, marksheet12, aadhaarFront, aadhaarBack } = data;

    // Upload each doc in parallel using the same resilient 3-layer strategy
    const uploads: Record<string, string | null> = {};

    const uploadQueue: { key: string; b64: string; prefix: string }[] = [];
    if (photo) uploadQueue.push({ key: "photoUrl", b64: photo, prefix: "photo" });
    if (degree) uploadQueue.push({ key: "degreeUrl", b64: degree, prefix: "degree" });
    if (marksheet) uploadQueue.push({ key: "marksheetUrl", b64: marksheet, prefix: "marksheet" });
    if (marksheet10) uploadQueue.push({ key: "marksheet10Url", b64: marksheet10, prefix: "marksheet10" });
    if (marksheet12) uploadQueue.push({ key: "marksheet12Url", b64: marksheet12, prefix: "marksheet12" });
    if (aadhaarFront) uploadQueue.push({ key: "idProofUrl", b64: aadhaarFront, prefix: "aadhaarfront" });
    if (aadhaarBack) uploadQueue.push({ key: "aadhaarBackUrl", b64: aadhaarBack, prefix: "aadhaarback" });
    if (idProof && !aadhaarFront) uploadQueue.push({ key: "idProofUrl", b64: idProof, prefix: "idproof" });

    // Upload in parallel to maximize speed and prevent serverless timeouts
    await Promise.all(
      uploadQueue.map(async (item) => {
        try {
          uploads[item.key] = await saveUploadLocally(item.b64, item.prefix);
        } catch (uploadErr) {
          console.warn(`Upload failed for ${item.prefix}:`, uploadErr);
          uploads[item.key] = null;
        }
      })
    );

    // Build update payload — only set fields that have a value
    const updateData: any = {};
    for (const [key, val] of Object.entries(uploads)) {
      if (val) updateData[key] = val;
    }

    // Always advance status to SUBMITTED
    if (app.status === "DRAFT" || app.status === "REJECTED") {
      updateData.status = "SUBMITTED";
    }

    await db.application.update({
      where: { id: app.id },
      data: updateData,
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/application");

    return NextResponse.json({ success: true, uploaded: Object.keys(uploads).filter(k => uploads[k]) });
  } catch (err: any) {
    console.error("[upload-docs] Error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
