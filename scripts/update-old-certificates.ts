import fs from "fs";
import path from "path";
import { db } from "../src/lib/db";
import { generateMembershipCertificate, generateRegistrationCertificate } from "../src/lib/certificates";
import { uploadToSupabase } from "../src/lib/supabase";

async function main() {
  console.log("Starting certificate regeneration for approved users...");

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

    // --- Process Certificate 1 (Membership Certificate) ---
    try {
      console.log(`Regenerating Certificate 1 (Membership)...`);
      const pdfBytes = await generateMembershipCertificate(certData);
      const pdfBuffer = Buffer.from(pdfBytes);

      let finalPath = app.certificate1Url;

      if (finalPath && finalPath.startsWith("/uploads/")) {
        const localFilePath = path.join(process.cwd(), "public", finalPath);
        const dir = path.dirname(localFilePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(localFilePath, pdfBuffer);
        console.log(`[LOCAL] Overwrote local certificate1 file at: ${localFilePath}`);
      } else if (finalPath && (finalPath.startsWith("http://") || finalPath.startsWith("https://"))) {
        const urlParts = finalPath.split("/");
        const fileName = urlParts[urlParts.length - 1];
        console.log(`[SUPABASE] Re-uploading certificate1 to Supabase: ${fileName}`);
        const uploadedUrl = await uploadToSupabase(pdfBuffer, fileName, "application/pdf");
        if (uploadedUrl) {
          console.log(`[SUPABASE] Successfully updated certificate1 file at: ${uploadedUrl}`);
        } else {
          console.error(`[SUPABASE] Failed to upload regenerated certificate1 for application: ${app.id}`);
        }
      } else {
        const c1Name = `Cert1_${app.id}_${Date.now()}.pdf`;
        console.log(`[NEW] Generating new certificate1 with filename: ${c1Name}`);
        let newPath = await uploadToSupabase(pdfBuffer, c1Name, "application/pdf");
        if (!newPath) {
          newPath = `/uploads/${c1Name}`;
          const localFilePath = path.join(process.cwd(), "public", newPath);
          const dir = path.dirname(localFilePath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(localFilePath, pdfBuffer);
        }
        await db.application.update({
          where: { id: app.id },
          data: { certificate1Url: newPath }
        });
        app.certificate1Url = newPath; // update in memory for reference
        console.log(`Saved new certificate1 URL to DB: ${newPath}`);
      }
    } catch (err) {
      console.error(`Error regenerating certificate1 for application ${app.id}:`, err);
    }

    // --- Process Certificate 2 (Registration Certificate) ---
    try {
      console.log(`Regenerating Certificate 2 (Registration)...`);
      const pdfBytes = await generateRegistrationCertificate(certData);
      const pdfBuffer = Buffer.from(pdfBytes);

      let finalPath = app.certificate2Url;

      if (finalPath && finalPath.startsWith("/uploads/")) {
        const localFilePath = path.join(process.cwd(), "public", finalPath);
        const dir = path.dirname(localFilePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(localFilePath, pdfBuffer);
        console.log(`[LOCAL] Overwrote local certificate2 file at: ${localFilePath}`);
      } else if (finalPath && (finalPath.startsWith("http://") || finalPath.startsWith("https://"))) {
        const urlParts = finalPath.split("/");
        const fileName = urlParts[urlParts.length - 1];
        console.log(`[SUPABASE] Re-uploading certificate2 to Supabase: ${fileName}`);
        const uploadedUrl = await uploadToSupabase(pdfBuffer, fileName, "application/pdf");
        if (uploadedUrl) {
          console.log(`[SUPABASE] Successfully updated certificate2 file at: ${uploadedUrl}`);
        } else {
          console.error(`[SUPABASE] Failed to upload regenerated certificate2 for application: ${app.id}`);
        }
      } else {
        const c2Name = `Cert2_${app.id}_${Date.now()}.pdf`;
        console.log(`[NEW] Generating new certificate2 with filename: ${c2Name}`);
        let newPath = await uploadToSupabase(pdfBuffer, c2Name, "application/pdf");
        if (!newPath) {
          newPath = `/uploads/${c2Name}`;
          const localFilePath = path.join(process.cwd(), "public", newPath);
          const dir = path.dirname(localFilePath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(localFilePath, pdfBuffer);
        }
        await db.application.update({
          where: { id: app.id },
          data: { certificate2Url: newPath }
        });
        console.log(`Saved new certificate2 URL to DB: ${newPath}`);
      }
    } catch (err) {
      console.error(`Error regenerating certificate2 for application ${app.id}:`, err);
    }
  }

  console.log("Certificate regeneration completed successfully!");
}

main()
  .catch((e) => {
    console.error("Fatal error during certificate regeneration:", e);
    process.exit(1);
  });
