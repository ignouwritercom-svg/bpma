import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

function findSpecializationByQualification(qualification: string): string {
  const q = (qualification || "").toUpperCase().trim();
  if (["BPT", "MPT", "DPT", "CPT", "PTA", "BPT (AM)", "B.VOC (PT)", "B.VOC", "BACHELOR OF VOCATIONAL STUDIES IN PHYSIOTHERAPY", "BACHELOR OF PHYSIOTHERAPY (AM)"].includes(q)) return "Physiotherapist";
  if (q.includes("VOCATIONAL") || q.includes("AM") || q.includes("ALTERNATIVE")) return "Physiotherapist";
  if (q === "BOT" || q === "MOT") return "Occupational Therapist";
  if (q === "BPO" || q === "MPO") return "Prosthetist Orthotist";
  if (q.includes("REHAB")) return "Rehabilitation";
  if (q.startsWith("M")) return "Physiotherapist";
  return "Physiotherapist";
}

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized — please log in" }, { status: 401 });
    }

    // 2. Resolve application
    const { app } = await resolveUserAndApplication(session);
    if (!app) {
      return NextResponse.json({ error: "Application not found. Please refresh." }, { status: 404 });
    }

    // 3. Parse body
    const data = await req.json();
    const {
      fullName, fatherName, mobile, dateOfBirth, gender, address, city, state, pincode,
      qualification, university, yearOfPassing, rollNumber, previousRegNo,
      isLifetime,
    } = data;

    // Basic validation
    if (!fullName || !fatherName || !dateOfBirth || !address || !university || !yearOfPassing || !rollNumber) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const cleanMobile = mobile ? String(mobile).trim() : "";

    // 4. Update DB in single atomic write + advance status to SUBMITTED
    const updated = await db.application.update({
      where: { id: app.id },
      data: {
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        ...(cleanMobile ? { mobile: cleanMobile } : {}),
        dateOfBirth: new Date(dateOfBirth),
        gender: gender || "Male",
        address: address.trim(),
        city: (city || "").trim(),
        state: (state || "").trim(),
        pincode: (pincode || "").trim(),
        qualification: (qualification || "BPT").toUpperCase().trim(),
        specialization: findSpecializationByQualification(qualification),
        university: university.trim(),
        yearOfPassing: parseInt(String(yearOfPassing), 10),
        rollNumber: rollNumber.trim(),
        previousRegNo: (previousRegNo || "").trim(),
        membershipType: "PRACTITIONER",
        isLifetime: isLifetime === true || isLifetime === "true",
        user: {
          update: {
            name: fullName.trim(),
            ...(cleanMobile ? { mobile: cleanMobile } : {})
          }
        }
      },
      select: { id: true, status: true, fatherName: true },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/application");

    return NextResponse.json({ success: true, appId: updated.id, status: updated.status });
  } catch (err: any) {
    console.error("[save-details] Error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error", code: err?.code },
      { status: 500 }
    );
  }
}
