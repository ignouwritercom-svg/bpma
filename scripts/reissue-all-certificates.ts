import fs from "fs";
import path from "path";
import { db } from "../src/lib/db";
import {
  generateMembershipCertificate,
  generateRegistrationCertificate,
  generateIdCard,
  generateStudentEnrollmentCertificate,
} from "../src/lib/certificates";
import { formatNameWithDegreeRules } from "../src/lib/courses";
import { uploadToSupabase } from "../src/lib/supabase";

function cleanNameRaw(name: string): string {
  if (!name) return "";
  let n = name.trim();
  while (true) {
    const before = n;
    n = n.replace(/^(DR|PT)[\.\s]+/i, "").trim();
    if (n === before) break;
  }
  while (true) {
    const before = n;
    n = n.replace(/[\s\(]+PT[\)]*$/i, "").trim();
    if (n === before) break;
  }
  return n;
}

async function main() {
  console.log("=========================================================");
  console.log("STARTING FULL RE-ISSUANCE OF ALL CERTIFICATES & ID CARDS ");
  console.log("=========================================================\n");

  const approvedApps = await db.application.findMany({
    where: {
      status: "APPROVED",
    },
  });

  console.log(`Found ${approvedApps.length} APPROVED applications in database to reissue.\n`);

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < approvedApps.length; i++) {
    const app = approvedApps[i];
    const qual = app.qualification || "BPT";
    const cleanedRawName = cleanNameRaw(app.fullName);
    const formattedName = formatNameWithDegreeRules(cleanedRawName, qual);

    console.log(`[${i + 1}/${approvedApps.length}] Reissuing for: ${app.fullName} (ID: ${app.id}, Mem #: ${app.membershipNumber || 'N/A'})`);
    console.log(`   Qualification: ${qual} | Cleaned Name: "${cleanedRawName}" | Formatted on Cert: "${formattedName}"`);

    // 1. Clean name in User & Application DB if it contains duplicate prefixes
    if (cleanedRawName !== app.fullName) {
      try {
        await db.application.update({
          where: { id: app.id },
          data: { fullName: cleanedRawName },
        });
        await db.user.update({
          where: { id: app.userId },
          data: { name: cleanedRawName },
        });
        console.log(`   Updated database fullName to cleaned: "${cleanedRawName}"`);
      } catch (dbErr) {
        console.warn(`   Could not update cleaned fullName in DB:`, dbErr);
      }
    }

    const dateOfBirthStr = typeof app.dateOfBirth === "string" ? app.dateOfBirth : app.dateOfBirth ? app.dateOfBirth.toISOString() : "1995-01-01";
    const issueDateStr = app.issueDate ? (typeof app.issueDate === "string" ? app.issueDate : app.issueDate.toISOString()) : new Date().toISOString();
    const expiryDateStr = app.expiryDate ? (typeof app.expiryDate === "string" ? app.expiryDate : app.expiryDate.toISOString()) : undefined;

    const certData = {
      fullName: cleanedRawName,
      fatherName: app.fatherName || "",
      dateOfBirth: dateOfBirthStr,
      gender: app.gender || "Male",
      address: app.address || "",
      city: app.city || "",
      state: app.state || "",
      pincode: app.pincode || "",
      mobile: app.mobile || "",
      email: app.email || "",
      qualification: qual,
      university: app.university || "",
      yearOfPassing: app.yearOfPassing || new Date().getFullYear(),
      rollNumber: app.rollNumber || "",
      previousRegNo: app.previousRegNo || "",
      membershipType: app.membershipType || "PRACTITIONER",
      membershipNumber: app.membershipNumber || "125000",
      refId: app.refId || "",
      issueDate: issueDateStr,
      expiryDate: expiryDateStr,
      isLifetime: app.isLifetime,
      photoUrl: app.photoUrl || "",
    };

    try {
      let c1Path: string | null = null;
      let c2Path: string | null = null;
      let idPath: string | null = null;

      if (app.membershipType === "STUDENT") {
        const studentCert = await generateStudentEnrollmentCertificate({
          ...certData,
          membershipType: "STUDENT",
        });
        const scName = `StudentCert_${app.id}_${Date.now()}.pdf`;
        c1Path = await uploadToSupabase(Buffer.from(studentCert), scName, "application/pdf");
        if (!c1Path) {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          c1Path = `/uploads/${scName}`;
          fs.writeFileSync(path.join(process.cwd(), "public", c1Path), Buffer.from(studentCert));
        }
      } else {
        // Practitioner / Associate: generate all 3 PDFs
        const cert1 = await generateMembershipCertificate(certData);
        const cert2 = await generateRegistrationCertificate(certData);
        const idCard = await generateIdCard(certData);

        const c1Name = `Cert1_${app.id}_${Date.now()}.pdf`;
        c1Path = await uploadToSupabase(Buffer.from(cert1), c1Name, "application/pdf");
        if (!c1Path) {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          c1Path = `/uploads/${c1Name}`;
          fs.writeFileSync(path.join(process.cwd(), "public", c1Path), Buffer.from(cert1));
        }

        const c2Name = `Cert2_${app.id}_${Date.now()}.pdf`;
        c2Path = await uploadToSupabase(Buffer.from(cert2), c2Name, "application/pdf");
        if (!c2Path) {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          c2Path = `/uploads/${c2Name}`;
          fs.writeFileSync(path.join(process.cwd(), "public", c2Path), Buffer.from(cert2));
        }

        const idName = `IDCard_${app.id}_${Date.now()}.pdf`;
        idPath = await uploadToSupabase(Buffer.from(idCard), idName, "application/pdf");
        if (!idPath) {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          idPath = `/uploads/${idName}`;
          fs.writeFileSync(path.join(process.cwd(), "public", idPath), Buffer.from(idCard));
        }
      }

      // Update Application DB record with new reissued certificate URLs
      await db.application.update({
        where: { id: app.id },
        data: {
          certificate1Url: c1Path || app.certificate1Url,
          certificate2Url: c2Path || app.certificate2Url,
          idCardUrl: idPath || app.idCardUrl,
          reviewedAt: new Date(),
          reviewedBy: "Batch Certificate Re-issuance Script",
        },
      });

      console.log(`   Successfully reissued all certificates & ID card for ${app.fullName}!`);
      successCount++;
    } catch (err: any) {
      console.error(`   Failed to reissue for application ${app.id}:`, err?.message || err);
      failCount++;
    }
  }

  console.log("\n=========================================================");
  console.log(`RE-ISSUANCE COMPLETE! Success: ${successCount}, Failed: ${failCount}`);
  console.log("=========================================================");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Fatal error during batch re-issuance:", e);
    process.exit(1);
  });
