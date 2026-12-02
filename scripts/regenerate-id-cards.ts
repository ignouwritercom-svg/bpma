import fs from "fs";
import path from "path";
import { db } from "../src/lib/db";
import { generateIdCard } from "../src/lib/certificates";
import { uploadToSupabase } from "../src/lib/supabase";

async function main() {
  console.log("Starting ID Card regeneration for approved users...");

  // Find all approved applications that are not STUDENT
  const approvedApps = await db.application.findMany({
    where: {
      status: "APPROVED",
      membershipType: {
        not: "STUDENT"
      }
    }
  });

  console.log(`Found ${approvedApps.length} approved practitioner/associate applications.`);

  for (const app of approvedApps) {
    console.log(`Processing Application ID: ${app.id} (${app.fullName})`);

    if (!app.membershipNumber || !app.refId || !app.issueDate) {
      console.warn(`Skipping Application ID: ${app.id} - missing critical details (membershipNumber/refId/issueDate)`);
      continue;
    }

    const dateOfBirthStr = typeof app.dateOfBirth === "string" ? app.dateOfBirth : app.dateOfBirth.toISOString();
    const issueDateStr = typeof app.issueDate === "string" ? app.issueDate : app.issueDate.toISOString();
    const expiryDateStr = app.expiryDate ? (typeof app.expiryDate === "string" ? app.expiryDate : app.expiryDate.toISOString()) : undefined;

    const certData = {
      fullName: app.fullName,
      fatherName: app.fatherName,
      dateOfBirth: dateOfBirthStr,
      gender: app.gender,
      address: app.address,
      city: app.city,
      state: app.state,
      pincode: app.pincode,
      mobile: app.mobile,
      email: app.email,
      qualification: app.qualification,
      university: app.university,
      yearOfPassing: app.yearOfPassing,
      rollNumber: app.rollNumber || "",
      previousRegNo: app.previousRegNo || "",
      membershipType: app.membershipType,
      membershipNumber: app.membershipNumber,
      refId: app.refId,
      issueDate: issueDateStr,
      expiryDate: expiryDateStr,
      isLifetime: app.isLifetime,
      photoUrl: app.photoUrl || ""
    };

    // --- Process ID Card ---
    try {
      console.log(`Regenerating ID Card...`);
      const pdfBytes = await generateIdCard(certData);
      const pdfBuffer = Buffer.from(pdfBytes);

      let finalPath = app.idCardUrl;

      if (finalPath && finalPath.startsWith("/uploads/")) {
        const localFilePath = path.join(process.cwd(), "public", finalPath);
        const dir = path.dirname(localFilePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(localFilePath, pdfBuffer);
        console.log(`[LOCAL] Overwrote local idCard file at: ${localFilePath}`);
      } else if (finalPath && (finalPath.startsWith("http://") || finalPath.startsWith("https://"))) {
        const urlParts = finalPath.split("/");
        const fileName = urlParts[urlParts.length - 1];
        console.log(`[SUPABASE] Re-uploading idCard to Supabase: ${fileName}`);
        const uploadedUrl = await uploadToSupabase(pdfBuffer, fileName, "application/pdf");
        if (uploadedUrl) {
          console.log(`[SUPABASE] Successfully updated idCard file at: ${uploadedUrl}`);
        } else {
          console.error(`[SUPABASE] Failed to upload regenerated idCard for application: ${app.id}`);
        }
      } else {
        const idCardName = `IDCard_${app.id}_${Date.now()}.pdf`;
        console.log(`[NEW] Generating new idCard with filename: ${idCardName}`);
        let newPath = await uploadToSupabase(pdfBuffer, idCardName, "application/pdf");
        if (!newPath) {
          newPath = `/uploads/${idCardName}`;
          const localFilePath = path.join(process.cwd(), "public", newPath);
          const dir = path.dirname(localFilePath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(localFilePath, pdfBuffer);
        }
        await db.application.update({
          where: { id: app.id },
          data: { idCardUrl: newPath }
        });
        console.log(`Saved new idCard URL to DB: ${newPath}`);
      }
    } catch (err) {
      console.error(`Error regenerating idCard for application ${app.id}:`, err);
    }
  }

  console.log("ID Card regeneration completed successfully!");
}

main()
  .catch((e) => {
    console.error("Fatal error during ID Card regeneration:", e);
    process.exit(1);
  });
