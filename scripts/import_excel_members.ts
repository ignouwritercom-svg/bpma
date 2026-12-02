import { PrismaClient } from "@prisma/client";
import * as xlsx from "xlsx";
import path from "path";

const db = new PrismaClient();

// Helper to clean name
function cleanName(name: any): string {
  if (!name) return "";
  let n = String(name).trim();
  // Remove starting and ending DR / PT details
  while (true) {
    const u = n.toUpperCase();
    if (u.startsWith("DR. ")) n = n.slice(4).trim();
    else if (u.startsWith("DR.")) n = n.slice(3).trim();
    else if (u.startsWith("DR ")) n = n.slice(3).trim();
    else if (u.startsWith("PT. ")) n = n.slice(4).trim();
    else if (u.startsWith("PT.")) n = n.slice(3).trim();
    else if (u.startsWith("PT ")) n = n.slice(3).trim();
    else break;
  }
  while (true) {
    const u = n.toUpperCase();
    if (u.endsWith(" (PT)")) n = n.slice(0, -5).trim();
    else if (u.endsWith(" ( PT)")) n = n.slice(0, -6).trim();
    else if (u.endsWith("(PT)")) n = n.slice(0, -4).trim();
    else if (u.endsWith(" PT")) n = n.slice(0, -3).trim();
    else break;
  }
  return n;
}

// Helper to clean mobile
function cleanMobile(mobile: any): string {
  if (!mobile) return "";
  let s = String(mobile).trim();
  // Take first 10-digit number if there's a slash or comma
  const match = s.match(/\d{10}/);
  if (match) {
    return match[0];
  }
  // Otherwise remove non-digits
  s = s.replace(/\D/g, "");
  if (s.length > 10) s = s.slice(-10);
  return s;
}

// Helper to parse DOB
function parseDob(dob: any): Date {
  if (!dob) return new Date("1995-01-01");
  try {
    const d = new Date(dob);
    if (!isNaN(d.getTime())) return d;
  } catch {}
  return new Date("1995-01-01");
}

// Specialization fallback
function findSpecializationByQualification(qual: string): string {
  const q = (qual || "").toUpperCase().trim();
  if (q.includes("YOGA")) return "Yoga Therapy";
  if (q.includes("ACUPUNCTURE") || q.includes("ACU")) return "Acupuncture Therapy";
  if (q.includes("MASSAGE")) return "Massage Therapy";
  if (q.includes("REFLEXOLOGY")) return "Reflexology Therapy";
  if (q.includes("HYDRO")) return "Hydrotherapy";
  if (q.includes("NATURO")) return "Naturopathy & Wellness";
  if (q.includes("WELLNESS")) return "Wellness & Lifestyle";
  if (q.includes("LAB") || q.includes("MLT")) return "Medical Laboratory Technology";
  if (q.includes("RAD") || q.includes("IMAGE") || q.includes("XRAY")) return "Radiology & Imaging Technology";
  if (q.includes("THEATRE") || q.includes("OTT")) return "Operation Theatre Technology";
  if (q.includes("TRAUMA") || q.includes("EMERGENCY")) return "Emergency & Trauma Care";
  if (q.includes("DIALYSIS")) return "Dialysis Technology";
  if (q.includes("OPTO") || q.includes("VISION")) return "Optometry & Vision Care";
  if (q.includes("NUTRITION") || q.includes("DIET")) return "Nutrition & Dietetics";
  if (q.includes("EDUCATOR") || q.includes("TRAINER")) return "Healthcare Educator / Trainer";
  if (q.includes("OCCUPATIONAL") || q.includes("BOT") || q.includes("MOT")) return "Occupational Therapy";
  if (q.includes("SPORTS")) return "Sports Injury Rehabilitation";
  if (q.includes("PAIN")) return "Pain Management Therapy";
  if (q.includes("POSTURAL")) return "Postural Therapy";
  if (q.includes("PROSTHETICS") || q.includes("ORTHOTICS")) return "Prosthetics & Orthotics";
  if (q.includes("GERIATRIC")) return "Geriatric Rehabilitation";
  if (q.includes("NEURO")) return "Neuro Rehabilitation";
  if (q.includes("REHABILITATION") || q.includes("REHAB")) return "Rehabilitation Therapy";
  return "Physiotherapist";
}

// Generate Ref ID
async function generateRefId(index: number): Promise<string> {
  const year = new Date().getFullYear();
  const nextNum = 200 + index; // Start at 200 for imported users to avoid collision
  return `BPMA-${year}-${nextNum.toString().padStart(5, '0')}`;
}

async function main() {
  const filePath = "C:\\Users\\ASUS\\Downloads\\BPMA EXCL.xlsx";
  console.log(`Reading Excel file: ${filePath}`);
  
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(worksheet) as any[];

  console.log(`Found ${rows.length} rows in Excel sheet.`);

  let successCount = 0;
  let skipCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    
    // Skip empty rows
    const rawName = row["PRACTISONER NAME"];
    const rawEmail = row["EMAIL"];
    const rawMobile = row["MOBILE"];
    if (!rawName || !rawEmail || !rawMobile) {
      console.log(`Row ${i + 1}: Skipping empty or incomplete row.`);
      skipCount++;
      continue;
    }

    const email = String(rawEmail).trim().toLowerCase();
    const mobile = cleanMobile(rawMobile);
    const fullName = cleanName(rawName);
    const fatherName = String(row["FATHER NAME "] || row["FATHER NAME"] || "").trim();
    const dob = parseDob(row["DOB"]);
    const qualification = String(row["COURSE"] || "BPT").trim();
    const specialization = findSpecializationByQualification(qualification);
    
    // Membership Number - strip decimals if any
    let membershipNumber = "";
    if (row["MEMBERSHIP NUMBER"]) {
      const rawNum = parseFloat(row["MEMBERSHIP NUMBER"]);
      membershipNumber = isNaN(rawNum) ? String(row["MEMBERSHIP NUMBER"]).trim() : Math.floor(rawNum).toString();
    } else {
      membershipNumber = Math.floor(125000 + Math.random() * 100000).toString();
    }

    const address = String(row["ADDRESS"] || "").trim();
    const paymentId = String(row["PEYMENT ID"] || `direct_import_${Math.random().toString(36).substr(2, 9)}`).trim();

    // Check if user already exists
    const existingUser = await db.user.findFirst({
      where: {
        OR: [
          { email: email },
          { mobile: mobile }
        ]
      }
    });

    if (existingUser) {
      console.log(`Row ${i + 1}: Skipping, user already exists with Email: ${email} or Mobile: ${mobile}`);
      skipCount++;
      continue;
    }

    try {
      const refId = await generateRefId(i);
      
      // 1. Create User
      const user = await db.user.create({
        data: {
          clerkId: `clerk_imported_${membershipNumber}_${Math.random().toString(36).substr(2, 5)}`,
          email: email,
          mobile: mobile,
          name: fullName,
          role: "practitioner",
          refId: refId
        }
      });

      // 2. Dates
      const issueDate = new Date();
      const expiryDate = new Date();
      expiryDate.setFullYear(issueDate.getFullYear() + 5);

      // 3. Create Application
      const application = await db.application.create({
        data: {
          userId: user.id,
          fullName: fullName,
          fatherName: fatherName,
          dateOfBirth: dob,
          gender: "Male",
          address: address,
          city: "Imported",
          state: "Delhi",
          pincode: "110001",
          mobile: mobile,
          email: email,
          qualification: qualification,
          specialization: specialization,
          university: "Imported University",
          yearOfPassing: new Date().getFullYear(),
          status: "APPROVED",
          membershipNumber: membershipNumber,
          refId: refId,
          issueDate: issueDate,
          expiryDate: expiryDate,
          reviewedAt: new Date(),
          reviewedBy: "Excel Sheet Auto Import"
        }
      });

      // 4. Create Payment
      await db.payment.create({
        data: {
          applicationId: application.id,
          razorpayOrderId: `order_imported_${membershipNumber}`,
          razorpayPaymentId: paymentId,
          amount: 250000,
          currency: "INR",
          status: "paid",
          method: "UPI",
          paidAt: new Date()
        }
      });

      console.log(`Row ${i + 1}: Successfully created account for ${fullName} (Mem ID: ${membershipNumber})`);
      successCount++;
    } catch (err: any) {
      console.error(`Row ${i + 1}: Failed to create account:`, err.message || err);
      skipCount++;
    }
  }

  console.log(`\nImport complete! Success: ${successCount}, Skipped/Failed: ${skipCount}`);
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
