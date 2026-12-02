import fs from "fs";
import path from "path";
import { db } from "../src/lib/db";
import { generateFeeSlip } from "../src/lib/certificates";
import { uploadToSupabase } from "../src/lib/supabase";

async function main() {
  console.log("Starting fee slip PDF regeneration for all users...");

  // Find all applications with a fee slip URL
  const applications = await db.application.findMany({
    where: {
      feeSlipUrl: { not: null }
    },
    include: {
      payment: true
    }
  });

  console.log(`Found ${applications.length} applications with existing fee slips.`);

  for (const app of applications) {
    console.log(`Processing Application ID: ${app.id} (${app.fullName})`);

    const dateOfBirthStr = typeof app.dateOfBirth === "string" ? app.dateOfBirth : app.dateOfBirth.toISOString();
    
    // Determine payment details
    const paymentId = app.payment?.razorpayPaymentId || "MOCK_PAYMENT";
    // Amount in Rupees (DB amount is in paise)
    const amount = app.payment?.amount ? (app.payment.amount / 100) : 2500;
    const paymentDateStr = app.payment?.paidAt 
      ? (typeof app.payment.paidAt === "string" ? app.payment.paidAt : app.payment.paidAt.toISOString())
      : app.createdAt.toISOString();

    const slipData = {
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
      membershipNumber: app.membershipNumber || "PENDING",
      refId: app.refId || "",
      isLifetime: app.isLifetime,
      paymentId: paymentId,
      paymentAmount: amount,
      paymentDate: paymentDateStr
    };

    try {
      console.log(`Regenerating Fee Slip PDF...`);
      const pdfBytes = await generateFeeSlip(slipData);
      const pdfBuffer = Buffer.from(pdfBytes);

      const slipName = `FeeSlip_${app.id}_${Date.now()}.pdf`;
      console.log(`[NEW] Generating new fee slip with filename: ${slipName}`);
      let newPath = await uploadToSupabase(pdfBuffer, slipName, "application/pdf");
      if (!newPath) {
        newPath = `/uploads/${slipName}`;
        const localFilePath = path.join(process.cwd(), "public", newPath);
        const dir = path.dirname(localFilePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(localFilePath, pdfBuffer);
      }
      
      await db.application.update({
        where: { id: app.id },
        data: { feeSlipUrl: newPath }
      });
      console.log(`Saved new fee slip URL to DB: ${newPath}`);
    } catch (err) {
      console.error(`Error regenerating fee slip for application ${app.id}:`, err);
    }
  }

  console.log("Fee slip regeneration completed successfully!");
}

main()
  .catch((e) => {
    console.error("Fatal error during fee slip regeneration:", e);
    process.exit(1);
  });
