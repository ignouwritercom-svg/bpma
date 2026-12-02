import { NextRequest, NextResponse } from "next/server";
import { db, mockDb } from "@/lib/db";
import { getCurrentUserSession } from "@/lib/auth";
import {
  generateMembershipCertificate,
  generateRegistrationCertificate,
  generateStudentEnrollmentCertificate,
} from "@/lib/certificates";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentUserSession();
    if (!session) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    const { searchParams } = new URL(req.url);
    const userIdParam = searchParams.get("userId") || searchParams.get("id");
    const type = searchParams.get("type") || "membership"; // "membership" or "registration"

    let targetUserId = session.userId;
    if (userIdParam) {
      if (session.role !== "admin") {
        return new NextResponse("Unauthorized: Only admins can view other members' certificates", { status: 403 });
      }
      targetUserId = userIdParam;
    }

    let app = await db.application.findUnique({ where: { userId: targetUserId } });
    if (!app) {
      app = await mockDb.application.findUnique({ where: { userId: targetUserId } });
    }

    if (!app) {
      return new NextResponse("Application not found for this member", { status: 404 });
    }

    // Always generate the certificate PDF dynamically on-the-fly to guarantee latest title & details
    // (Bypass stale stored cache unless cached=true is explicitly requested)
    const forceCached = searchParams.get("cached") === "true";
    const storedUrl = type === "registration" ? app.certificate2Url : app.certificate1Url;

    if (forceCached && storedUrl) {
      if (storedUrl.startsWith("http")) {
        return NextResponse.redirect(storedUrl, 302);
      }
      if (storedUrl.startsWith("/uploads/")) {
        const localFilePath = path.join(process.cwd(), "public", storedUrl);
        if (fs.existsSync(localFilePath)) {
          const fileBuffer = fs.readFileSync(localFilePath);
          return new NextResponse(fileBuffer, {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `inline; filename="${path.basename(storedUrl)}"`,
            },
          });
        }
      }
    }

    // Otherwise, generate the certificate PDF on-the-fly dynamically
    const membershipNumber = app.membershipNumber || "125000";
    const issueDate = app.issueDate || new Date();
    const expiryDate = app.expiryDate || new Date();
    if (!app.issueDate) {
      expiryDate.setFullYear(issueDate.getFullYear() + 5);
    }

    const certData = {
      fullName: app.fullName,
      fatherName: app.fatherName || "",
      dateOfBirth: app.dateOfBirth ? new Date(app.dateOfBirth).toISOString() : new Date("2000-01-01").toISOString(),
      gender: app.gender || "Male",
      address: app.address || "",
      city: app.city || "",
      state: app.state || "",
      pincode: app.pincode || "",
      mobile: app.mobile || "",
      email: app.email || "",
      qualification: app.qualification || "BPT",
      university: app.university || "",
      yearOfPassing: app.yearOfPassing || new Date().getFullYear(),
      membershipNumber,
      refId: app.refId || "",
      issueDate: issueDate.toISOString(),
      expiryDate: expiryDate.toISOString(),
      isLifetime: app.isLifetime,
      photoUrl: app.photoUrl
    };

    let pdfBytes: Uint8Array;
    let filename = "";

    if (app.membershipType === "STUDENT" && type !== "registration") {
      pdfBytes = await generateStudentEnrollmentCertificate({
        ...certData,
        membershipType: "STUDENT"
      });
      filename = `StudentEnrollment_${app.id}.pdf`;
    } else if (type === "registration") {
      pdfBytes = await generateRegistrationCertificate(certData);
      filename = `RegistrationCertificate_${app.id}.pdf`;
    } else {
      pdfBytes = await generateMembershipCertificate(certData);
      filename = `MembershipCertificate_${app.id}.pdf`;
    }

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    console.error("Error generating/serving certificate:", err);
    return new NextResponse(`Error serving certificate: ${err?.message || err}`, { status: 500 });
  }
}
