"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { uploadToSupabase } from "@/lib/supabase";
import { loginUser, registerUser, logoutUser, getCurrentUserSession, generateRefId, resolveUserAndApplication } from "@/lib/auth";
import { 
  generateFeeSlip, 
  generateMembershipCertificate, 
  generateRegistrationCertificate, 
  generateIdCard, 
  generateNotaryFormat,
  generateStudentEnrollmentCertificate
} from "@/lib/certificates";
import { 
  sendWelcomeEmail, 
  sendPaymentConfirmedEmail, 
  sendExamPassedEmail, 
  sendCertificatesReadyEmail, 
  sendApplicationRejectedEmail, 
  sendPartnerStudentAddedEmail,
  sendDirectMembershipActiveEmail,
  sendContactSubmissionEmail,
  sendCustomEmail,
  sendPartnerInquiryAdminNotificationEmail,
  sendPartnerApprovalConfirmationEmail
} from "@/lib/email";
import fs from "fs";
import path from "path";

import { findSpecializationByQualification } from "@/lib/courses";

export async function getCoursePricesAction(): Promise<Record<string, number>> {
  try {
    const setting = await db.setting.findUnique({ where: { key: "course_prices" } });
    if (setting && setting.value) return JSON.parse(setting.value);
  } catch (e) {
    console.error("Failed to parse course prices:", e);
  }
  return {};
}

export interface CourseEntry {
  code: string;
  name: string;
  specialization: string;
  category: string;
}

export async function getCoursesAction(): Promise<CourseEntry[] | null> {
  try {
    const setting = await db.setting.findUnique({ where: { key: "course_list" } });
    if (setting && setting.value) return JSON.parse(setting.value) as CourseEntry[];
  } catch (e) {
    console.error("Failed to parse course list:", e);
  }
  return null; // null = use static default
}

export async function adminSaveCoursesAction(courses: CourseEntry[]) {
  await db.setting.upsert({
    where: { key: "course_list" },
    update: { value: JSON.stringify(courses) },
    create: { key: "course_list", value: JSON.stringify(courses) }
  });
  revalidatePath("/register");
  revalidatePath("/admin");
  return { success: true };
}

export async function getCoursePrice(qualification: string): Promise<number> {
  const q = (qualification || "").toUpperCase().trim();
  try {
    const prices = await getCoursePricesAction();
    if (prices && prices[q] !== undefined) return Number(prices[q]);
  } catch (e) {
    console.error("Failed to get custom course price:", e);
  }
  if (q === "MPT" || q === "MOT" || q === "PHD" || q.startsWith("M")) return 12500;
  if (q === "CPT" || q === "PTA" || q.startsWith("C")) return 6500;
  if (q.startsWith("D")) return 8500;
  if (q.startsWith("B") || q.includes("BACHELOR") || q.includes("VOCATIONAL") || q.includes("B.VOC")) return 9750;
  return 9750;
}

// Helper to save a PDF Buffer (try Supabase first, then local FS, then null)
async function safeSavePdf(buffer: Buffer, filename: string): Promise<string | null> {
  // 1. Try Supabase
  const supaUrl = await uploadToSupabase(buffer, filename, "application/pdf");
  if (supaUrl) return supaUrl;
  // 2. Local FS (works on dev, may fail on Vercel read-only)
  try {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    return `/uploads/${filename}`;
  } catch {
    console.warn(`PDF local FS write failed for ${filename} — likely Vercel read-only FS`);
    return null;
  }
}

// Helper to save base64 uploads (try Supabase Storage first, fallback to local)
export async function saveUploadLocally(base64Data: string, prefix: string): Promise<string> {
  try {
    const matches = base64Data.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      throw new Error("Invalid base64 string format");
    }

    const mimeType = matches[1];
    let ext = mimeType.split("/")[1] || "png";
    // Clean up complex mime type extensions
    if (ext.includes("wordprocessingml")) ext = "docx";
    else if (ext.includes("spreadsheetml")) ext = "xlsx";
    else if (ext.includes("presentationml")) ext = "pptx";
    else if (ext.includes("msword")) ext = "doc";
    else if (ext.includes("excel") || ext.includes("ms-excel")) ext = "xls";
    else if (ext.includes("pdf")) ext = "pdf";
    else {
      const parts = ext.split(".");
      ext = parts[parts.length - 1] || "png";
    }

    const filename = `${prefix}_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}.${ext}`;

    // Attempt Supabase Upload
    try {
      const supabaseUrl = await uploadToSupabase(base64Data, filename, mimeType);
      if (supabaseUrl) {
        console.log(`Successfully uploaded ${filename} to Supabase: ${supabaseUrl}`);
        return supabaseUrl;
      }
    } catch (supabaseErr) {
      console.warn(`Supabase upload failed for ${filename}:`, supabaseErr);
    }

    // Local filesystem fallback (works on dev, fails silently on Vercel read-only FS)
    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const dataBuffer = Buffer.from(matches[2], "base64");
      const filePath = path.join(uploadDir, filename);
      fs.writeFileSync(filePath, dataBuffer);
      return `/uploads/${filename}`;
    } catch (fsErr) {
      console.warn(`Local filesystem write failed for ${filename} (likely read-only on Vercel):`, fsErr);
    }

    // Last resort: store base64 data URL directly in DB (works everywhere)
    // Truncate to a safe preview key so it doesn't bloat the DB column
    console.warn(`Both Supabase and filesystem failed — storing data URL reference for ${filename}`);
    return `data:${mimeType};name=${filename};base64,${matches[2].substring(0, 50)}...STORED_INLINE`;
  } catch (error) {
    console.error("File upload failed entirely:", error);
    // Return a placeholder URL so the action doesn't crash — admin can re-request docs
    return `/uploads/pending_${prefix}_${Date.now()}.bin`;
  }
}

// ------------------------------------------
// AUTH ACTIONS
// ------------------------------------------
export async function loginAction(prevState: any, formData: FormData) {
  const email = formData.get("email") as string;
  const mobile = formData.get("mobile") as string;

  if (!email || !mobile) {
    return { error: "Please fill in all fields" };
  }

  const result = await loginUser(email, mobile);
  if (!result.success) {
    return { error: result.error || "Login failed" };
  }

  // Redirect based on role
  const role = result.user.role;
  if (role === "admin") {
    redirect("/admin");
  } else if (role === "partner") {
    redirect("/partner");
  } else {
    redirect("/dashboard");
  }
}

export async function registerAction(prevState: any, formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const mobile = formData.get("mobile") as string;
  const state = formData.get("state") as string;

  if (!name || !email || !mobile || !state) {
    return { error: "Please fill in all fields" };
  }

  const result = await registerUser({ name, email, mobile, state });
  if (!result.success) {
    return { error: result.error || "Membership setup failed" };
  }

  // Send auto welcome email via Resend
  await sendWelcomeEmail(email, {
    name,
    passwordMobile: mobile,
    refId: result.user.refId
  });

  redirect("/dashboard/application");
}

export async function logoutAction() {
  await logoutUser();
  redirect("/login");
}

export async function setUserPasswordAction(password: string) {
  const session = await getCurrentUserSession();
  if (!session) throw new Error("Unauthorized");

  await db.user.update({
    where: { id: session.userId },
    data: { password }
  });

  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return { success: true };
}

export async function adminUpdateUserPasswordAction(targetUserId: string, password: string) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    throw new Error("Unauthorized");
  }

  await db.user.update({
    where: { id: targetUserId },
    data: { password }
  });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}

// ------------------------------------------
// COMBINED DETAILS ACTION (single atomic write for new 2-step form)
// ------------------------------------------
export async function saveAllDetailsAction(data: {
  fullName?: string;
  fatherName: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  qualification: string;
  university: string;
  yearOfPassing: string | number;
  rollNumber: string;
  previousRegNo?: string;
  membershipType: string;
  isLifetime: boolean;
}) {
  const session = await getCurrentUserSession();
  if (!session) throw new Error("Unauthorized");

  const { app } = await resolveUserAndApplication(session);
  if (!app) throw new Error("Application not found. Please refresh and try again.");

  await db.application.update({
    where: { id: app.id },
    data: {
      ...(data.fullName ? {
        fullName: data.fullName.trim(),
        user: {
          update: {
            name: data.fullName.trim()
          }
        }
      } : {}),
      fatherName: data.fatherName,
      dateOfBirth: new Date(data.dateOfBirth),
      gender: data.gender,
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      qualification: data.qualification,
      specialization: findSpecializationByQualification(data.qualification),
      university: data.university,
      yearOfPassing: parseInt(String(data.yearOfPassing), 10),
      rollNumber: data.rollNumber,
      previousRegNo: data.previousRegNo || "",
      membershipType: data.membershipType,
      isLifetime: data.isLifetime === true,
      // Advance to SUBMITTED so user can reach payment page after details are saved
      ...(app.status === "DRAFT" ? { status: "SUBMITTED" } : {}),
    },
  });

  revalidatePath("/dashboard/application");
  revalidatePath("/dashboard");
  return { success: true };
}

// ------------------------------------------
// APPLICATION STEP FORM ACTIONS
// ------------------------------------------
export async function saveApplicationStepAction(step: number, data: any) {
  const session = await getCurrentUserSession();
  if (!session) throw new Error("Unauthorized");

  const { dbUser, app } = await resolveUserAndApplication(session);

  if (!app) throw new Error("Application not found");

  const updateData: any = {};

  if (step === 1) {
    // Personal details
    if (data.fullName) {
      updateData.fullName = data.fullName.trim();
      updateData.user = {
        update: {
          name: data.fullName.trim()
        }
      };
    }
    updateData.fatherName = data.fatherName;
    updateData.dateOfBirth = new Date(data.dateOfBirth);
    updateData.gender = data.gender;
    updateData.address = data.address;
    updateData.city = data.city;
    updateData.state = data.state;
    updateData.pincode = data.pincode;
  } else if (step === 2) {
    // Academic details
    updateData.qualification = data.qualification;
    updateData.specialization = findSpecializationByQualification(data.qualification);
    updateData.university = data.university;
    updateData.yearOfPassing = parseInt(data.yearOfPassing, 10);
    updateData.rollNumber = data.rollNumber;
    updateData.previousRegNo = data.previousRegNo || "";
  } else if (step === 3) {
    // Membership details
    updateData.membershipType = data.membershipType;
    updateData.isLifetime = data.isLifetime === "true" || data.isLifetime === true;
  } else if (step === 4) {
    // 6 mandatory docs + 1 optional — matching resilient fallback flow
    const uploadPromises: { key: string; promise: Promise<string> }[] = [];
    if (data.photo) uploadPromises.push({ key: "photoUrl", promise: saveUploadLocally(data.photo, "photo") });
    if (data.degree) uploadPromises.push({ key: "degreeUrl", promise: saveUploadLocally(data.degree, "degree") });
    if (data.marksheet) uploadPromises.push({ key: "marksheetUrl", promise: saveUploadLocally(data.marksheet, "marksheet") });
    if (data.idProof) uploadPromises.push({ key: "idProofUrl", promise: saveUploadLocally(data.idProof, "idproof") });
    // New fields matching resilient fallback
    if (data.marksheet10) uploadPromises.push({ key: "marksheet10Url", promise: saveUploadLocally(data.marksheet10, "marksheet10") });
    if (data.marksheet12) uploadPromises.push({ key: "marksheet12Url", promise: saveUploadLocally(data.marksheet12, "marksheet12") });
    if (data.aadhaarFront) uploadPromises.push({ key: "idProofUrl", promise: saveUploadLocally(data.aadhaarFront, "aadhaarfront") });
    if (data.aadhaarBack) uploadPromises.push({ key: "aadhaarBackUrl", promise: saveUploadLocally(data.aadhaarBack, "aadhaarback") });

    if (uploadPromises.length > 0) {
      const results = await Promise.all(uploadPromises.map(u => u.promise));
      uploadPromises.forEach((u, idx) => {
        updateData[u.key] = results[idx];
      });
    }
    // Change status to SUBMITTED when final step is saved, only if it was draft or rejected
    if (app.status === "DRAFT" || app.status === "REJECTED") {
      updateData.status = "SUBMITTED";
    }
  }

  await db.application.update({
    where: { id: app.id },
    data: updateData
  });

  revalidatePath("/dashboard/application");
  return { success: true };
}

// ------------------------------------------
// REAL PAYMENT ACTION
// ------------------------------------------

export async function processRealPaymentAction(applicationId: string, paymentId: string) {
  const session = await getCurrentUserSession();
  if (!session) throw new Error("Unauthorized");

  const app = await db.application.findUnique({
    where: { id: applicationId }
  });

  if (!app) throw new Error("Application not found");

  const basePrice = await getCoursePrice(app.qualification);
  const settings = await db.setting.findMany();
  const addonSetting = settings.find(s => s.key === "lifetime_addon");
  const lifetimeAddon = addonSetting && addonSetting.value ? Number(addonSetting.value) : 5000;
  const amount = basePrice + (app.isLifetime ? lifetimeAddon : 0);
  const orderId = `order_${Math.random().toString(36).substr(2, 9)}`;

  // Create payment record in DB
  const payment = await db.payment.create({
    data: {
      applicationId: app.id,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      amount: amount * 100, // paise
      status: "paid",
      method: "upi",
      paidAt: new Date().toISOString(),
      feeSlipGenerated: true
    }
  });

  // Generate Fee Slip PDF buffer
  const feeSlipBuffer = await generateFeeSlip({
    fullName: app.fullName,
    fatherName: app.fatherName,
    dateOfBirth: new Date(app.dateOfBirth).toISOString(),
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
    paymentDate: new Date().toISOString()
  });

  // Save PDF to Supabase Storage with local fallback
  const feeSlipName = `FeeSlip_${app.id}_${Date.now()}.pdf`;
  let feeSlipPath = await uploadToSupabase(Buffer.from(feeSlipBuffer), feeSlipName, "application/pdf");
  if (!feeSlipPath) {
    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
      fs.writeFileSync(path.join(process.cwd(), "public", `uploads/${feeSlipName}`), Buffer.from(feeSlipBuffer));
      feeSlipPath = `/uploads/${feeSlipName}`;
    } catch (fsErr) {
      console.warn("Fee slip FS write failed (Vercel):", fsErr);
      feeSlipPath = null;
    }
  }

  // Generate pre-filled Notary Affidavit
  const notaryBuffer = await generateNotaryFormat({
    fullName: app.fullName,
    fatherName: app.fatherName,
    dateOfBirth: new Date(app.dateOfBirth).toISOString(),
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
    membershipNumber: "PENDING",
    refId: app.refId || ""
  });

  const notaryName = `Notary_${app.id}_${Date.now()}.pdf`;
  let notaryPath = await uploadToSupabase(Buffer.from(notaryBuffer), notaryName, "application/pdf");
  if (!notaryPath) {
    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
      fs.writeFileSync(path.join(process.cwd(), "public", `uploads/${notaryName}`), Buffer.from(notaryBuffer));
      notaryPath = `/uploads/${notaryName}`;
    } catch (fsErr) {
      console.warn("Notary FS write failed (Vercel):", fsErr);
      notaryPath = null;
    }
  }

  // Update application with fee receipt & status
  await db.application.update({
    where: { id: app.id },
    data: {
      status: "EXAM_PENDING",
      feeSlipUrl: feeSlipPath,
      notaryUrl: notaryPath
    }
  });

  // Send Email with fee slip attached
  await sendPaymentConfirmedEmail(app.email, {
    name: app.fullName,
    amountPaid: amount,
    paymentId: paymentId,
    feeSlipBuffer: Buffer.from(feeSlipBuffer)
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/payment");
  return { success: true };
}

// ------------------------------------------
// MCQ EXAM ACTIONS
// ------------------------------------------
export async function submitExamAction(applicationId: string, scorePercentage: number, answers: any) {
  const session = await getCurrentUserSession();
  if (!session) throw new Error("Unauthorized");

  const app = await db.application.findUnique({
    where: { id: applicationId }
  });
  if (!app) throw new Error("Application not found");

  const totalQuestionsSetting = await db.setting.findUnique({ where: { key: "quiz_total_questions" } });
  const passingPctSetting = await db.setting.findUnique({ where: { key: "quiz_passing_percentage" } });

  const totalQuestions = totalQuestionsSetting ? parseInt(totalQuestionsSetting.value, 10) : 30;
  const passingPercentage = passingPctSetting ? parseInt(passingPctSetting.value, 10) : 0;

  // Validate the answers against the course-specific questions
  const courseCode = app.specialization || "Physiotherapist";
  let questions = await db.examQuestion.findMany({
    where: {
      isActive: true,
      courseCode: courseCode
    }
  });

  if (questions.length === 0 && courseCode !== "Physiotherapist") {
    questions = await db.examQuestion.findMany({
      where: {
        isActive: true,
        courseCode: "Physiotherapist"
      }
    });
  }

  // Fallback to mockDb if the query returned no questions (e.g. database not seeded)
  if (questions.length === 0) {
    const { mockDb } = require("@/lib/db");
    questions = await mockDb.examQuestion.findMany({
      where: {
        isActive: true,
        courseCode: courseCode
      }
    });

    if (questions.length === 0 && courseCode !== "Physiotherapist") {
      questions = await mockDb.examQuestion.findMany({
        where: {
          isActive: true,
          courseCode: "Physiotherapist"
        }
      });
    }
  }

  let correctCount = 0;
  questions.forEach((q) => {
    if (answers[q.id] === q.correctAnswer) {
      correctCount++;
    }
  });

  const realScorePercentage = questions.length > 0 ? (correctCount / questions.length) * 100 : 0;
  const passed = realScorePercentage >= passingPercentage;
  const rawScore = correctCount;

  // Record Attempt
  await db.examAttempt.create({
    data: {
      applicationId: app.id,
      answers: answers,
      score: rawScore, // raw score
      totalQuestions: questions.length || totalQuestions,
      passed: passed
    }
  });

  const nextStatus = passed ? "UNDER_REVIEW" : "EXAM_PENDING";

  // Update Application Exam Score
  await db.application.update({
    where: { id: app.id },
    data: {
      examScore: rawScore,
      examTotal: questions.length || totalQuestions,
      examPassed: passed,
      examPassedAt: passed ? new Date() : null,
      status: nextStatus
    }
  });

  if (passed) {
    // Send email notifying exam pass
    await sendExamPassedEmail(app.email, {
      name: app.fullName,
      score: realScorePercentage
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/exam");
  return { success: true, passed, score: realScorePercentage };
}

// ------------------------------------------
// ADMIN ACTIONS
// ------------------------------------------
export async function adminApproveApplicationAction(applicationId: string) {
  try {
    const session = await getCurrentUserSession();
    if (!session || session.role !== "admin") {
      return { success: false, error: "Unauthorized access" };
    }

    const { mockDb } = await import("@/lib/db");

    let app;
    try {
      app = await db.application.findUnique({
        where: { id: applicationId }
      });
    } catch {
      app = await mockDb.application.findUnique({
        where: { id: applicationId }
      });
    }
    if (!app) throw new Error("Application not found");

    // Generate 6-digit Membership Number: 125000 + random offset
    const membershipNumber = app.membershipNumber || Math.floor(125000 + Math.random() * 100000).toString();
    const issueDate = new Date();
    const expiryDate = new Date();
    expiryDate.setFullYear(issueDate.getFullYear() + 5); // 5 year validity

    const certData = {
      fullName: app.fullName,
      fatherName: app.fatherName,
      dateOfBirth: new Date(app.dateOfBirth).toISOString(),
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
      membershipNumber,
      refId: app.refId || "",
      issueDate: issueDate.toISOString(),
      expiryDate: expiryDate.toISOString(),
      isLifetime: app.isLifetime,
      photoUrl: app.photoUrl
    };

    // --- Branch: STUDENT gets Enrollment Certificate, others get full set ---
    if (app.membershipType === "STUDENT") {
      // Generate Student Enrollment Certificate only
      const studentCert = await generateStudentEnrollmentCertificate({
        ...certData,
        membershipType: "STUDENT"
      });

      const scName = `StudentCert_${app.id}_${Date.now()}.pdf`;
      let scPath = await uploadToSupabase(Buffer.from(studentCert), scName, "application/pdf");
      if (!scPath) {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          scPath = `/uploads/${scName}`;
          fs.writeFileSync(path.join(process.cwd(), "public", scPath), Buffer.from(studentCert));
        } catch (fsErr) {
          console.warn("FS write failed (Vercel):", fsErr);
          scPath = null;
        }
      }

      try {
        await db.application.update({
          where: { id: app.id },
          data: {
            status: "APPROVED",
            membershipNumber,
            issueDate,
            expiryDate,
            certificate1Url: scPath,   // Student Enrollment Certificate
            certificate2Url: null,
            idCardUrl: null,
            reviewedAt: new Date(),
            reviewedBy: "Admin Registry"
          }
        });
      } catch {
        await mockDb.application.update({
          where: { id: app.id },
          data: {
            status: "APPROVED",
            membershipNumber,
            issueDate,
            expiryDate,
            certificate1Url: scPath,
            certificate2Url: null,
            idCardUrl: null,
            reviewedAt: new Date(),
            reviewedBy: "Admin Registry"
          }
        });
      }

      try {
        await sendCertificatesReadyEmail(app.email, {
          name: app.fullName,
          membershipNumber,
          cert1Buffer: Buffer.from(studentCert),
          cert2Buffer: Buffer.from(studentCert), // same doc, email still expects 3 buffers
          idCardBuffer: Buffer.from(studentCert)
        });
      } catch (emailErr) {
        console.error("Email send failed during student cert approval:", emailErr);
      }

    } else {
      // PRACTITIONER / ASSOCIATE: Generate full set of 3 documents
      const cert1 = await generateMembershipCertificate(certData);
      const cert2 = await generateRegistrationCertificate(certData);
      const idCard = await generateIdCard(certData);

      // Save PDF files to Supabase with local fallback
      const c1Name = `Cert1_${app.id}_${Date.now()}.pdf`;
      let c1Path = await uploadToSupabase(Buffer.from(cert1), c1Name, "application/pdf");
      if (!c1Path) {
        try {
          c1Path = `/uploads/${c1Name}`;
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          fs.writeFileSync(path.join(process.cwd(), "public", c1Path), Buffer.from(cert1));
        } catch (fsErr) {
          console.warn("FS write failed (Vercel):", fsErr);
          c1Path = null;
        }
      }

      const c2Name = `Cert2_${app.id}_${Date.now()}.pdf`;
      let c2Path = await uploadToSupabase(Buffer.from(cert2), c2Name, "application/pdf");
      if (!c2Path) {
        try {
          c2Path = `/uploads/${c2Name}`;
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          fs.writeFileSync(path.join(process.cwd(), "public", c2Path), Buffer.from(cert2));
        } catch (fsErr) {
          console.warn("FS write failed (Vercel):", fsErr);
          c2Path = null;
        }
      }

      const idName = `IDCard_${app.id}_${Date.now()}.pdf`;
      let idPath = await uploadToSupabase(Buffer.from(idCard), idName, "application/pdf");
      if (!idPath) {
        try {
          idPath = `/uploads/${idName}`;
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          fs.writeFileSync(path.join(process.cwd(), "public", idPath), Buffer.from(idCard));
        } catch (fsErr) {
          console.warn("FS write failed (Vercel):", fsErr);
          idPath = null;
        }
      }

      // Update Application Record in DB
      try {
        await db.application.update({
          where: { id: app.id },
          data: {
            status: "APPROVED",
            membershipNumber,
            issueDate,
            expiryDate,
            certificate1Url: c1Path,
            certificate2Url: c2Path,
            idCardUrl: idPath,
            reviewedAt: new Date(),
            reviewedBy: "Admin Registry"
          }
        });
      } catch {
        await mockDb.application.update({
          where: { id: app.id },
          data: {
            status: "APPROVED",
            membershipNumber,
            issueDate,
            expiryDate,
            certificate1Url: c1Path,
            certificate2Url: c2Path,
            idCardUrl: idPath,
            reviewedAt: new Date(),
            reviewedBy: "Admin Registry"
          }
        });
      }

      // Send certificates ready email
      try {
        await sendCertificatesReadyEmail(app.email, {
          name: app.fullName,
          membershipNumber,
          cert1Buffer: Buffer.from(cert1),
          cert2Buffer: Buffer.from(cert2),
          idCardBuffer: Buffer.from(idCard)
        });
      } catch (emailErr) {
        console.error("Email send failed during approval:", emailErr);
      }
    }

    try {
      revalidatePath("/admin");
      revalidatePath("/admin/applications");
    } catch {}

    return { success: true };
  } catch (err: any) {
    console.error("Error in adminApproveApplicationAction:", err);
    return { success: false, error: err?.message || "Approval failed." };
  }
}

export async function adminRejectApplicationAction(applicationId: string, adminNote: string) {
  try {
    const session = await getCurrentUserSession();
    if (!session || session.role !== "admin") {
      return { success: false, error: "Unauthorized access" };
    }

    const { mockDb } = await import("@/lib/db");

    let app;
    try {
      app = await db.application.findUnique({
        where: { id: applicationId }
      });
    } catch {
      app = await mockDb.application.findUnique({
        where: { id: applicationId }
      });
    }
    if (!app) throw new Error("Application not found");

    try {
      await db.application.update({
        where: { id: applicationId },
        data: {
          status: "REJECTED",
          adminNote,
          reviewedAt: new Date(),
          reviewedBy: "Admin Registry"
        }
      });
    } catch {
      await mockDb.application.update({
        where: { id: applicationId },
        data: {
          status: "REJECTED",
          adminNote,
          reviewedAt: new Date(),
          reviewedBy: "Admin Registry"
        }
      });
    }

    // Send rejection email
    try {
      await sendApplicationRejectedEmail(app.email, {
        name: app.fullName,
        adminNote
      });
    } catch (emailErr) {
      console.error("Rejection email error:", emailErr);
    }

    try {
      revalidatePath("/admin");
      revalidatePath("/admin/applications");
    } catch {}

    return { success: true };
  } catch (err: any) {
    console.error("Error in adminRejectApplicationAction:", err);
    return { success: false, error: err?.message || "Rejection failed." };
  }
}

export async function adminDirectRegisterMemberAction(data: {
  fullName: string;
  fatherName: string;
  dateOfBirth: string;
  gender: string;
  email: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  qualification: string;
  university: string;
  yearOfPassing: number;
  rollNumber?: string;
  customRegistrationNumber?: string;
  paymentMethod: string;
  paymentDetails?: string;
  photoUrl?: string;
  degreeUrl?: string;
  marksheetUrl?: string;
  marksheet10Url?: string;
  marksheet12Url?: string;
  idProofUrl?: string;
  aadhaarBackUrl?: string;
  otherDoc1Url?: string;
}) {
  try {
    const session = await getCurrentUserSession();
    if (!session || session.role !== "admin") {
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }

    if (!data.fullName || !data.email || !data.mobile) {
      return { success: false, error: "Full Name, Email Address, and Mobile Number are required." };
    }

    const { mockDb } = await import("@/lib/db");

    // Check if user already exists
    let existingEmail = null;
    let existingMobile = null;
    try {
      existingEmail = await db.user.findFirst({ where: { email: data.email } });
      existingMobile = await db.user.findFirst({ where: { mobile: data.mobile } });
    } catch (err) {
      console.warn("DB user find failed, trying mockDb:", err);
      existingEmail = await mockDb.user.findFirst({ where: { email: data.email } });
      existingMobile = await mockDb.user.findFirst({ where: { mobile: data.mobile } });
    }

    if (existingEmail || existingMobile) {
      return { success: false, error: "A user with this email or mobile number already exists." };
    }

    // Safely parse date of birth
    let parsedDob = new Date(data.dateOfBirth);
    if (isNaN(parsedDob.getTime())) {
      parsedDob = new Date("1995-01-01");
    }

    // 1. Create User
    const refId = await generateRefId();
    let user;
    try {
      user = await db.user.create({
        data: {
          clerkId: `clerk_${Math.random().toString(36).substr(2, 9)}`,
          email: data.email,
          mobile: data.mobile,
          name: data.fullName,
          role: "practitioner",
          refId
        }
      });
    } catch (err) {
      console.warn("DB user create failed, creating in mockDb:", err);
      user = await mockDb.user.create({
        data: {
          clerkId: `clerk_${Math.random().toString(36).substr(2, 9)}`,
          email: data.email,
          mobile: data.mobile,
          name: data.fullName,
          role: "practitioner",
          refId
        }
      });
    }

    // 2. Generate Membership number & Dates
    let membershipNumber = data.customRegistrationNumber?.trim() || "";
    if (!membershipNumber) {
      membershipNumber = Math.floor(125000 + Math.random() * 100000).toString();
    }
    const issueDate = new Date();
    const expiryDate = new Date();
    expiryDate.setFullYear(issueDate.getFullYear() + 5);

    // 3. Create APPROVED Application
    const appPayload = {
      userId: user.id,
      fullName: data.fullName,
      fatherName: data.fatherName || "",
      dateOfBirth: parsedDob,
      gender: data.gender || "Male",
      address: data.address || "",
      city: data.city || "",
      state: data.state || "",
      pincode: data.pincode || "",
      mobile: data.mobile,
      email: data.email,
      qualification: data.qualification || "BPT",
      specialization: findSpecializationByQualification(data.qualification),
      university: data.university || "",
      yearOfPassing: data.yearOfPassing || new Date().getFullYear(),
      rollNumber: data.rollNumber || null,
      photoUrl: data.photoUrl || null,
      degreeUrl: data.degreeUrl || null,
      marksheetUrl: data.marksheetUrl || null,
      marksheet10Url: data.marksheet10Url || null,
      marksheet12Url: data.marksheet12Url || null,
      idProofUrl: data.idProofUrl || null,
      aadhaarBackUrl: data.aadhaarBackUrl || null,
      otherDoc1Url: data.otherDoc1Url || null,
      status: "APPROVED" as const,
      refId,
      membershipNumber,
      issueDate,
      expiryDate,
      reviewedAt: new Date(),
      reviewedBy: "Admin Direct Registration"
    };

    let app;
    try {
      app = await db.application.create({ data: appPayload });
    } catch (err) {
      console.warn("DB application create failed, creating in mockDb:", err);
      app = await mockDb.application.create({ data: appPayload });
    }

    // 4. Create Payment Record (Approved/Paid)
    const amountVal = 0;
    const orderId = `direct_order_${Math.random().toString(36).substr(2, 9)}`;
    const paymentId = data.paymentDetails || `direct_pay_${data.paymentMethod || "CASH"}_${Math.random().toString(36).substr(2, 9)}`;

    const paymentPayload = {
      applicationId: app.id,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      amount: amountVal,
      currency: "INR",
      status: "paid",
      method: data.paymentMethod || "CASH",
      paidAt: new Date()
    };

    try {
      await db.payment.create({ data: paymentPayload });
    } catch (err) {
      console.warn("DB payment create failed, creating in mockDb:", err);
      try {
        await mockDb.payment.create({ data: paymentPayload });
      } catch {}
    }

    // 5. Generate Certificates
    const certData = {
      fullName: data.fullName,
      fatherName: data.fatherName || "",
      dateOfBirth: parsedDob.toISOString(),
      gender: data.gender || "Male",
      address: data.address || "",
      city: data.city || "",
      state: data.state || "",
      pincode: data.pincode || "",
      mobile: data.mobile,
      email: data.email,
      qualification: data.qualification || "BPT",
      university: data.university || "",
      yearOfPassing: data.yearOfPassing || new Date().getFullYear(),
      membershipNumber,
      refId,
      issueDate: issueDate.toISOString(),
      expiryDate: expiryDate.toISOString(),
      isLifetime: false,
      photoUrl: null
    };

    let cert1: Uint8Array | null = null;
    let cert2: Uint8Array | null = null;
    let idCard: Uint8Array | null = null;

    try {
      cert1 = await generateMembershipCertificate(certData);
    } catch (err) {
      console.error("Failed to generate membership certificate:", err);
    }

    try {
      cert2 = await generateRegistrationCertificate(certData);
    } catch (err) {
      console.error("Failed to generate registration certificate:", err);
    }

    try {
      idCard = await generateIdCard(certData);
    } catch (err) {
      console.error("Failed to generate ID card:", err);
    }

    // Save PDF files to Supabase with local fallback
    let c1Path: string | null = null;
    let c2Path: string | null = null;
    let idPath: string | null = null;

    if (cert1) {
      const c1Name = `Cert1_${app.id}_${Date.now()}.pdf`;
      c1Path = await uploadToSupabase(Buffer.from(cert1), c1Name, "application/pdf");
      if (!c1Path) {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          c1Path = `/uploads/${c1Name}`;
          fs.writeFileSync(path.join(process.cwd(), "public", c1Path), Buffer.from(cert1));
        } catch (fsErr) {
          console.warn("FS write failed for cert1:", fsErr);
          c1Path = null;
        }
      }
    }

    if (cert2) {
      const c2Name = `Cert2_${app.id}_${Date.now()}.pdf`;
      c2Path = await uploadToSupabase(Buffer.from(cert2), c2Name, "application/pdf");
      if (!c2Path) {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          c2Path = `/uploads/${c2Name}`;
          fs.writeFileSync(path.join(process.cwd(), "public", c2Path), Buffer.from(cert2));
        } catch (fsErr) {
          console.warn("FS write failed for cert2:", fsErr);
          c2Path = null;
        }
      }
    }

    if (idCard) {
      const idName = `IDCard_${app.id}_${Date.now()}.pdf`;
      idPath = await uploadToSupabase(Buffer.from(idCard), idName, "application/pdf");
      if (!idPath) {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          idPath = `/uploads/${idName}`;
          fs.writeFileSync(path.join(process.cwd(), "public", idPath), Buffer.from(idCard));
        } catch (fsErr) {
          console.warn("FS write failed for idCard:", fsErr);
          idPath = null;
        }
      }
    }

    // Update Application Record with certificate URLs
    if (c1Path || c2Path || idPath) {
      try {
        await db.application.update({
          where: { id: app.id },
          data: {
            certificate1Url: c1Path,
            certificate2Url: c2Path,
            idCardUrl: idPath
          }
        });
      } catch (err) {
        console.warn("DB update for certificates failed, trying mockDb:", err);
        try {
          await mockDb.application.update({
            where: { id: app.id },
            data: {
              certificate1Url: c1Path,
              certificate2Url: c2Path,
              idCardUrl: idPath
            }
          });
        } catch {}
      }
    }

    // Send Direct Membership Active Email
    if (cert1 && cert2 && idCard) {
      try {
        await sendDirectMembershipActiveEmail(data.email, {
          name: data.fullName,
          membershipNumber,
          passwordMobile: data.mobile,
          qualification: data.qualification || "BPT",
          cert1Buffer: Buffer.from(cert1),
          cert2Buffer: Buffer.from(cert2),
          idCardBuffer: Buffer.from(idCard)
        });
      } catch (emailErr) {
        console.error("Direct membership email error:", emailErr);
      }
    }

    try {
      revalidatePath("/admin");
    } catch {}

    return { success: true, membershipNumber };
  } catch (error: any) {
    console.error("Error in adminDirectRegisterMemberAction:", error);
    return { success: false, error: error?.message || "An unexpected error occurred during direct registration." };
  }
}

export async function adminResetExamAction(applicationId: string) {
  // Clear previous exam attempts
  await db.examAttempt.deleteMany({
    where: { applicationId }
  });

  // Reset exam status to EXAM_PENDING
  await db.application.update({
    where: { id: applicationId },
    data: {
      status: "EXAM_PENDING",
      examScore: null,
      examTotal: null,
      examPassed: null,
      examPassedAt: null
    }
  });

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  return { success: true };
}

export async function adminSaveNoticeAction(noticeId: string | null, data: any) {
  if (noticeId) {
    await db.notice.update({
      where: { id: noticeId },
      data: {
        title: data.title,
        titleHindi: data.titleHindi,
        content: data.content,
        contentHindi: data.contentHindi,
        type: data.type,
        isPopup: data.isPopup === true || data.isPopup === "true",
        isActive: data.isActive === true || data.isActive === "true"
      }
    });
  } else {
    await db.notice.create({
      data: {
        title: data.title,
        titleHindi: data.titleHindi,
        content: data.content,
        contentHindi: data.contentHindi,
        type: data.type,
        isPopup: data.isPopup === true || data.isPopup === "true",
        isActive: data.isActive === true || data.isActive === "true"
      }
    });
  }

  revalidatePath("/admin/notices");
  revalidatePath("/");
  return { success: true };
}

export async function adminDeleteNoticeAction(noticeId: string) {
  await db.notice.delete({
    where: { id: noticeId }
  });
  revalidatePath("/admin/notices");
  revalidatePath("/");
  return { success: true };
}

export async function adminSaveQuestionAction(questionId: string | null, data: any) {
  if (questionId) {
    await db.examQuestion.update({
      where: { id: questionId },
      data: {
        question: data.question,
        optionA: data.optionA,
        optionB: data.optionB,
        optionC: data.optionC,
        optionD: data.optionD,
        correctAnswer: data.correctAnswer,
        category: data.category,
        difficulty: data.difficulty,
        isActive: data.isActive === true || data.isActive === "true",
        courseCode: data.courseCode || "Physiotherapist"
      }
    });
  } else {
    await db.examQuestion.create({
      data: {
        question: data.question,
        optionA: data.optionA,
        optionB: data.optionB,
        optionC: data.optionC,
        optionD: data.optionD,
        correctAnswer: data.correctAnswer,
        category: data.category,
        difficulty: data.difficulty,
        isActive: data.isActive === true || data.isActive === "true",
        courseCode: data.courseCode || "Physiotherapist"
      }
    });
  }

  revalidatePath("/admin/exam");
  return { success: true };
}

export async function adminDeleteQuestionAction(questionId: string) {
  await db.examQuestion.delete({
    where: { id: questionId }
  });
  revalidatePath("/admin/exam");
  return { success: true };
}

export async function adminUpdateSettingsAction(settings: Record<string, string>) {
  for (const [key, value] of Object.entries(settings)) {
    await db.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value }
    });
  }

  revalidatePath("/admin/settings");
  revalidatePath("/dashboard/application");
  return { success: true };
}

export async function adminUpdateSeoAction(
  pageKey: string,
  data: {
    title: string;
    description: string;
    keywords?: string;
    canonicalUrl?: string;
    structuredData?: string;
  }
) {
  await db.seoMeta.upsert({
    where: { pageKey },
    update: {
      title: data.title,
      description: data.description,
      keywords: data.keywords || "",
      canonicalUrl: data.canonicalUrl || "",
      structuredData: data.structuredData || ""
    },
    create: {
      pageKey,
      title: data.title,
      description: data.description,
      keywords: data.keywords || "",
      canonicalUrl: data.canonicalUrl || "",
      structuredData: data.structuredData || ""
    }
  });

  revalidatePath("/admin/seo");
  revalidatePath(pageKey === "home" ? "/" : `/${pageKey}`);
  return { success: true };
}

export async function adminGetSeoMetasAction() {
  try {
    return await db.seoMeta.findMany();
  } catch (err) {
    console.error("Failed to fetch seo metas:", err);
    return [];
  }
}

export async function getSeoMetaAction(pageKey: string) {
  try {
    return await db.seoMeta.findUnique({
      where: { pageKey }
    });
  } catch (err) {
    console.error(`Failed to fetch seo meta for ${pageKey}:`, err);
    return null;
  }
}

// ------------------------------------------
// PARTNER PORTAL ACTIONS
// ------------------------------------------
export async function partnerAddStudentAction(data: { studentName: string; email: string; mobile: string; qualification: string; referralCode: string }) {
  const partner = await db.partner.findUnique({
    where: { referralCode: data.referralCode }
  });
  if (!partner) throw new Error("Partner not found with referral code");

  // Create Student
  const student = await db.partnerStudent.create({
    data: {
      partnerId: partner.id,
      studentName: data.studentName,
      email: data.email,
      mobile: data.mobile,
      qualification: data.qualification,
      marks: { Anatomy: 0, Physiology: 0, Clinical: 0 }
    }
  });

  // Create User credentials for student automatically in our system
  const refId = await generateRefId();
  try {
    const user = await db.user.create({
      data: {
        clerkId: `clerk_stud_${Math.random().toString(36).substr(2, 9)}`,
        email: data.email,
        mobile: data.mobile,
        name: data.studentName,
        role: "practitioner",
        refId
      }
    });

    // Create Application template linked to student
    const studentApp = await db.application.create({
      data: {
        userId: user.id,
        fullName: data.studentName,
        fatherName: "",
        dateOfBirth: new Date("2000-01-01"),
        gender: "Male",
        address: "",
        city: "",
        state: partner.state,
        pincode: "",
        mobile: data.mobile,
        email: data.email,
        qualification: data.qualification,
        specialization: findSpecializationByQualification(data.qualification),
        university: partner.organizationName,
        yearOfPassing: new Date().getFullYear(),
        status: "DRAFT",
        refId
      }
    });

    // Link application back to partner student record
    await db.partnerStudent.update({
      where: { id: student.id },
      data: { applicationId: studentApp.id }
    });
  } catch (err) {
    console.error("Student user auto-creation failed (might already exist):", err);
  }

  // Trigger Notification email to student with login info
  await sendPartnerStudentAddedEmail(data.email, {
    studentName: data.studentName,
    partnerName: partner.organizationName,
    passwordMobile: data.mobile
  });

  revalidatePath("/partner");
  revalidatePath("/partner/students");
  return { success: true };
}

export async function partnerUpdateStudentMarksAction(studentId: string, marks: { Anatomy: number; Physiology: number; Clinical: number }) {
  await db.partnerStudent.update({
    where: { id: studentId },
    data: {
      marks: marks
    }
  });

  revalidatePath("/partner");
  revalidatePath("/partner/marks");
  return { success: true };
}

export async function adminSaveOfficialDocumentAction(docId: string | null, data: any) {
  let fileUrl = data.fileUrl || "#";
  if (data.fileBase64) {
    fileUrl = await saveUploadLocally(data.fileBase64, "doc");
  }

  const payload = {
    title: data.title,
    code: data.code,
    desc: data.desc,
    size: data.size,
    type: data.type,
    fileUrl: fileUrl
  };

  if (docId) {
    await db.officialDocument.update({
      where: { id: docId },
      data: payload
    });
  } else {
    await db.officialDocument.create({
      data: payload
    });
  }

  revalidatePath("/admin");
  revalidatePath("/pre-registration-bills");
  return { success: true };
}

export async function adminDeleteOfficialDocumentAction(docId: string) {
  await db.officialDocument.delete({
    where: { id: docId }
  });

  revalidatePath("/admin");
  revalidatePath("/pre-registration-bills");
  return { success: true };
}

export async function adminCreatePartnerAction(data: {
  organizationName: string;
  email: string;
  mobile: string;
  type: string;
  state: string;
  referralCode: string;
}) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    throw new Error("Unauthorized access. Admin privileges required.");
  }

  const { organizationName, email, mobile, type, state, referralCode } = data;
  if (!organizationName || !email || !mobile || !type || !state || !referralCode) {
    throw new Error("Please fill in all fields.");
  }

  // 1. Check if email exists
  const existingUserByEmail = await db.user.findUnique({ where: { email } });
  if (existingUserByEmail) {
    throw new Error("Email already registered.");
  }

  // 2. Check if mobile exists
  const existingUserByMobile = await db.user.findUnique({ where: { mobile } });
  if (existingUserByMobile) {
    throw new Error("Mobile number already registered.");
  }

  // 3. Check if referral code exists
  const existingPartnerByCode = await db.partner.findUnique({ where: { referralCode } });
  if (existingPartnerByCode) {
    throw new Error("Partner Referral Code already exists.");
  }

  // 4. Generate user Ref ID
  const refId = await generateRefId();

  // 5. Create user
  const user = await db.user.create({
    data: {
      clerkId: `clerk_${Math.random().toString(36).substr(2, 9)}`,
      email,
      mobile,
      name: organizationName,
      role: "partner",
      refId
    }
  });

  // 6. Create partner
  await db.partner.create({
    data: {
      userId: user.id,
      organizationName,
      type,
      state,
      referralCode,
      isActive: true
    }
  });

  // 7. Send confirmation & login credentials email to partner
  try {
    await sendPartnerApprovalConfirmationEmail(email, {
      organizationName,
      passwordMobile: mobile,
      referralCode,
      type
    });
  } catch (err) {
    console.error("Failed to send partner registration email:", err);
  }

  revalidatePath("/admin");
  return { success: true };
}

// ------------------------------------------
// PARTNER INQUIRY ACTIONS
// ------------------------------------------
export async function submitPartnerInquiryAction(data: {
  organizationName: string;
  institutionType: string;
  website?: string;
  officialEmail: string;
  officialPhone: string;
  address: string;
  authorizedPersonName: string;
  designation: string;
  authorizedMobile: string;
  authorizedEmail: string;
  details?: string;
  registrationDoc?: string; // base64
  idProof?: string;         // base64
  logo?: string;            // base64
  otherDoc?: string;        // base64
}) {
  if (!data.organizationName || !data.institutionType || !data.officialEmail || !data.officialPhone || !data.address || !data.authorizedPersonName || !data.authorizedMobile || !data.authorizedEmail) {
    throw new Error("Please fill in all mandatory fields.");
  }

  // Handle file uploads if provided
  let registrationDocUrl: string | undefined = undefined;
  let idProofUrl: string | undefined = undefined;
  let logoUrl: string | undefined = undefined;
  let otherDocUrl: string | undefined = undefined;

  if (data.registrationDoc && data.registrationDoc.startsWith("data:")) {
    registrationDocUrl = await saveUploadLocally(data.registrationDoc, `inq_reg_${data.organizationName.replace(/[^a-zA-Z0-9]/g, "_")}`);
  }
  if (data.idProof && data.idProof.startsWith("data:")) {
    idProofUrl = await saveUploadLocally(data.idProof, `inq_id_${data.authorizedPersonName.replace(/[^a-zA-Z0-9]/g, "_")}`);
  }
  if (data.logo && data.logo.startsWith("data:")) {
    logoUrl = await saveUploadLocally(data.logo, `inq_logo_${data.organizationName.replace(/[^a-zA-Z0-9]/g, "_")}`);
  }
  if (data.otherDoc && data.otherDoc.startsWith("data:")) {
    otherDocUrl = await saveUploadLocally(data.otherDoc, `inq_other_${data.organizationName.replace(/[^a-zA-Z0-9]/g, "_")}`);
  }

  // 1. Create Partner Inquiry Record
  const inquiry = await db.partnerInquiry.create({
    data: {
      organizationName: data.organizationName,
      institutionType: data.institutionType,
      website: data.website || null,
      officialEmail: data.officialEmail,
      officialPhone: data.officialPhone,
      address: data.address,
      authorizedPersonName: data.authorizedPersonName,
      designation: data.designation,
      authorizedMobile: data.authorizedMobile,
      authorizedEmail: data.authorizedEmail,
      details: data.details || null,
      registrationDocUrl: registrationDocUrl || null,
      idProofUrl: idProofUrl || null,
      logoUrl: logoUrl || null,
      otherDocUrl: otherDocUrl || null,
      status: "PENDING"
    }
  });

  // 2. Send notification email to Admin
  try {
    await sendPartnerInquiryAdminNotificationEmail({
      organizationName: data.organizationName,
      institutionType: data.institutionType,
      website: data.website,
      officialEmail: data.officialEmail,
      officialPhone: data.officialPhone,
      address: data.address,
      authorizedPersonName: data.authorizedPersonName,
      designation: data.designation,
      authorizedMobile: data.authorizedMobile,
      authorizedEmail: data.authorizedEmail,
      details: data.details,
      registrationDocUrl,
      idProofUrl,
      logoUrl,
      otherDocUrl
    });
  } catch (err) {
    console.error("Failed to send admin partner inquiry notification email:", err);
  }

  revalidatePath("/admin");
  return { success: true, inquiryId: inquiry.id };
}

export async function adminApprovePartnerInquiryAction(inquiryId: string, customReferralCode?: string) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    throw new Error("Unauthorized access. Admin privileges required.");
  }

  const inquiry = await db.partnerInquiry.findUnique({ where: { id: inquiryId } });
  if (!inquiry) {
    throw new Error("Partner inquiry not found.");
  }

  const targetEmail = inquiry.authorizedEmail || inquiry.officialEmail;
  const targetMobile = inquiry.authorizedMobile || inquiry.officialPhone;

  // 1. Check if user already exists
  let user = await db.user.findUnique({ where: { email: targetEmail } });
  if (!user) {
    // Generate user Ref ID
    const refId = await generateRefId();
    user = await db.user.create({
      data: {
        clerkId: `clerk_${Math.random().toString(36).substr(2, 9)}`,
        email: targetEmail,
        mobile: targetMobile,
        name: inquiry.organizationName,
        role: "partner",
        refId
      }
    });
  } else if (user.role !== "partner") {
    // Upgrade existing user role to partner
    user = await db.user.update({
      where: { id: user.id },
      data: { role: "partner" }
    });
  }

  // 2. Check if partner already exists
  let partner = await db.partner.findFirst({ where: { userId: user.id } });
  
  // Generate referral code if not provided
  const stateCode = (inquiry.address || "INDIA").substring(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const referralCode = customReferralCode || `BPMA-${stateCode}-${randomSuffix}`;

  if (!partner) {
    partner = await db.partner.create({
      data: {
        userId: user.id,
        organizationName: inquiry.organizationName,
        type: inquiry.institutionType.toLowerCase(),
        state: inquiry.address.split(",").pop()?.trim() || "India",
        referralCode,
        isActive: true
      }
    });
  }

  // 3. Mark inquiry as APPROVED
  await db.partnerInquiry.update({
    where: { id: inquiryId },
    data: { status: "APPROVED" }
  });

  // 4. Send congratulations email with login details to the partner
  try {
    await sendPartnerApprovalConfirmationEmail(targetEmail, {
      organizationName: inquiry.organizationName,
      authorizedPersonName: inquiry.authorizedPersonName,
      passwordMobile: targetMobile,
      referralCode: partner.referralCode,
      type: inquiry.institutionType
    });
  } catch (err) {
    console.error("Failed to send partner selection email:", err);
  }

  revalidatePath("/admin");
  revalidatePath("/partner");
  return { success: true, partnerCode: partner.referralCode };
}

export async function adminDeletePartnerInquiryAction(inquiryId: string) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    throw new Error("Unauthorized access. Admin privileges required.");
  }

  await db.partnerInquiry.delete({ where: { id: inquiryId } });
  revalidatePath("/admin");
  return { success: true };
}


export async function registerPublicAction(data: {
  name: string;
  fatherName: string;
  dateOfBirth: string;
  mobile: string;
  email: string;
  address: string;
  nameRefCode?: string;
  qualification: string;
  specialization?: string; // Add this!
  university: string;
  photo: string;
  marksheetLast: string;
  marksheet10: string;
  marksheet12: string;
  aadhaarFront: string;
  aadhaarBack: string;
  otherDoc1?: string;
  otherDoc2?: string;
  paymentId: string;
  amount: number;
}) {
  // 1. Check if email exists
  const existingUserByEmail = await db.user.findUnique({ where: { email: data.email } });
  if (existingUserByEmail) {
    throw new Error("Email already registered.");
  }

  // 2. Check if mobile exists
  const existingUserByMobile = await db.user.findUnique({ where: { mobile: data.mobile } });
  if (existingUserByMobile) {
    throw new Error("Mobile number already registered.");
  }

  // 3. Generate user Ref ID
  const refId = await generateRefId();

  // 4. Create user
  const user = await db.user.create({
    data: {
      clerkId: `clerk_${Math.random().toString(36).substr(2, 9)}`,
      email: data.email,
      mobile: data.mobile,
      name: data.name,
      role: "practitioner",
      refId
    }
  });

  // 5. Upload files
  // 5. Upload files in parallel
  const [
    photoUrl,
    marksheetUrl,
    degreeUrl,
    idProofUrl,
    marksheet10Url,
    marksheet12Url,
    aadhaarBackUrl,
    otherDoc1Url,
    otherDoc2Url,
  ] = await Promise.all([
    saveUploadLocally(data.photo, "photo"),
    saveUploadLocally(data.marksheetLast, "marksheet"),
    saveUploadLocally(data.marksheet12, "degree"),
    saveUploadLocally(data.aadhaarFront, "idproof"),
    saveUploadLocally(data.marksheet10, "marksheet10"),
    saveUploadLocally(data.marksheet12, "marksheet12"),
    saveUploadLocally(data.aadhaarBack, "aadhaarback"),
    data.otherDoc1 ? saveUploadLocally(data.otherDoc1, "otherdoc1") : Promise.resolve(null),
    data.otherDoc2 ? saveUploadLocally(data.otherDoc2, "otherdoc2") : Promise.resolve(null),
  ]);

  // Map qualification to membershipType
  let membershipType = "PRACTITIONER";
  if (data.qualification === "DPT") membershipType = "ASSOCIATE";
  if (data.qualification === "CPT") membershipType = "ASSOCIATE";
  if (data.qualification === "BPT") membershipType = "PRACTITIONER";
  if (data.qualification === "MPT" || data.qualification === "MPD") membershipType = "PRACTITIONER";

  // 6. Create application
  const app = await db.application.create({
    data: {
      userId: user.id,
      fullName: data.name,
      fatherName: data.fatherName,
      dateOfBirth: new Date(data.dateOfBirth),
      gender: "Male",
      address: data.address,
      city: "",
      state: "Delhi",
      pincode: "",
      mobile: data.mobile,
      email: data.email,
      qualification: data.qualification,
      specialization: data.specialization || findSpecializationByQualification(data.qualification),
      university: data.university,
      yearOfPassing: new Date().getFullYear(),
      status: "EXAM_PENDING",
      membershipType,
      isLifetime: false,
      refId,
      photoUrl,
      degreeUrl,
      marksheetUrl,
      idProofUrl,
      marksheet10Url,
      marksheet12Url,
      aadhaarBackUrl,
      otherDoc1Url,
      otherDoc2Url,
      nameRefCode: data.nameRefCode || ""
    }
  });

  // 7. Create payment record
  const payment = await db.payment.create({
    data: {
      applicationId: app.id,
      razorpayOrderId: `order_${Math.random().toString(36).substr(2, 9)}`,
      razorpayPaymentId: data.paymentId,
      amount: data.amount * 100, // paise
      status: "paid",
      method: "upi",
      paidAt: new Date().toISOString(),
      feeSlipGenerated: true
    }
  });

  // 8. Generate Fee Slip PDF buffer
  const feeSlipBuffer = await generateFeeSlip({
    fullName: app.fullName,
    fatherName: app.fatherName,
    dateOfBirth: new Date(app.dateOfBirth).toISOString(),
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
    membershipNumber: "PENDING",
    refId: app.refId || "",
    isLifetime: app.isLifetime,
    paymentId: data.paymentId,
    paymentAmount: data.amount,
    paymentDate: new Date().toISOString()
  });

  const feeSlipName = `FeeSlip_${app.id}_${Date.now()}.pdf`;
  let feeSlipPath = await safeSavePdf(Buffer.from(feeSlipBuffer), feeSlipName);

  // 9. Generate pre-filled Notary Affidavit
  const notaryBuffer = await generateNotaryFormat({
    fullName: app.fullName,
    fatherName: app.fatherName,
    dateOfBirth: new Date(app.dateOfBirth).toISOString(),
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
    membershipNumber: "PENDING",
    refId: app.refId || ""
  });

  const notaryName = `Notary_${app.id}_${Date.now()}.pdf`;
  let notaryPath = await safeSavePdf(Buffer.from(notaryBuffer), notaryName);

  // Update application with fee receipt & notary
  await db.application.update({
    where: { id: app.id },
    data: {
      feeSlipUrl: feeSlipPath,
      notaryUrl: notaryPath
    }
  });

  // 10. Login User session
  const sessionData = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    refId: user.refId
  };

  const COOKIE_NAME = "bpma_session";
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, JSON.stringify(sessionData), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/"
  });

  // 11. Send welcome email & payment email
  try {
    await sendWelcomeEmail(user.email, {
      name: user.name,
      passwordMobile: user.mobile,
      refId: user.refId
    });
    await sendPaymentConfirmedEmail(user.email, {
      name: user.name,
      amountPaid: data.amount,
      paymentId: data.paymentId,
      feeSlipBuffer: Buffer.from(feeSlipBuffer)
    });
  } catch (emailErr) {
    console.error("Failed to send welcome/payment email:", emailErr);
  }

  return { success: true };
}

export async function uploadSignedNotaryAction(applicationId: string, base64Data: string) {
  try {
    const session = await getCurrentUserSession();
    if (!session) throw new Error("Unauthorized");

    const uploadedUrl = await saveUploadLocally(base64Data, "signed_notary");

    await db.application.update({
      where: { id: applicationId },
      data: {
        uploadedNotaryUrl: uploadedUrl
      }
    });

    revalidatePath("/dashboard");
    revalidatePath("/admin");

    return { success: true, url: uploadedUrl };
  } catch (error: any) {
    console.error("Failed to upload signed notary:", error);
    return { success: false, error: error.message || "Failed to upload document" };
  }
}

export async function registerStep1Action(data: {
  name: string;
  fatherName: string;
  dateOfBirth: string;
  mobile: string;
  email: string;
  address: string;
  nameRefCode?: string;
  qualification: string;
  specialization?: string;
  university: string;
}) {
  // Check if email already registered
  const existingUserByEmail = await db.user.findUnique({ where: { email: data.email } });
  if (existingUserByEmail) {
    const existingApp = await db.application.findFirst({ where: { userId: existingUserByEmail.id } });
    if (existingApp && existingApp.status !== "DRAFT") {
      throw new Error("Email already registered and application has been submitted. Please login to your account.");
    }
  }

  // Check if mobile already registered
  const existingUserByMobile = await db.user.findUnique({ where: { mobile: data.mobile } });
  if (existingUserByMobile) {
    const existingApp = await db.application.findFirst({ where: { userId: existingUserByMobile.id } });
    if (existingApp && existingApp.status !== "DRAFT") {
      throw new Error("Mobile number already registered and application has been submitted. Please login to your account.");
    }
  }

  let user = existingUserByEmail || existingUserByMobile;
  let refId = user ? user.refId : await generateRefId();

  if (!user) {
    user = await db.user.create({
      data: {
        clerkId: `clerk_${Math.random().toString(36).substr(2, 9)}`,
        email: data.email,
        mobile: data.mobile,
        name: data.name,
        role: "practitioner",
        refId
      }
    });
  } else {
    user = await db.user.update({
      where: { id: user.id },
      data: {
        name: data.name,
        email: data.email,
        mobile: data.mobile
      }
    });
  }

  // Map qualification to membershipType
  let membershipType = "PRACTITIONER";
  if (data.qualification === "DPT") membershipType = "ASSOCIATE";
  if (data.qualification === "CPT") membershipType = "ASSOCIATE";
  if (data.qualification === "BPT") membershipType = "PRACTITIONER";
  if (data.qualification === "MPT" || data.qualification === "MPD") membershipType = "PRACTITIONER";

  const existingApp = await db.application.findFirst({ where: { userId: user.id } });

  if (!existingApp) {
    await db.application.create({
      data: {
        userId: user.id,
        fullName: data.name,
        fatherName: data.fatherName,
        dateOfBirth: new Date(data.dateOfBirth),
        gender: "Male",
        address: data.address,
        city: "",
        state: "Delhi",
        pincode: "",
        mobile: data.mobile,
        email: data.email,
        qualification: data.qualification,
        specialization: data.specialization || findSpecializationByQualification(data.qualification),
        university: data.university,
        yearOfPassing: new Date().getFullYear(),
        status: "DRAFT",
        membershipType,
        isLifetime: false,
        refId,
        nameRefCode: data.nameRefCode || ""
      }
    });
  } else {
    await db.application.update({
      where: { id: existingApp.id },
      data: {
        fullName: data.name,
        fatherName: data.fatherName,
        dateOfBirth: new Date(data.dateOfBirth),
        address: data.address,
        mobile: data.mobile,
        email: data.email,
        qualification: data.qualification,
        specialization: data.specialization || findSpecializationByQualification(data.qualification),
        university: data.university,
        membershipType,
        nameRefCode: data.nameRefCode || ""
      }
    });
  }

  // Login session
  const sessionData = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    refId: user.refId,
    mobile: user.mobile
  };

  const COOKIE_NAME = "bpma_session";
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, JSON.stringify(sessionData), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/"
  });

  // Send credentials email
  try {
    await sendWelcomeEmail(user.email, {
      name: user.name,
      passwordMobile: user.mobile,
      refId: user.refId
    });
  } catch (emailErr) {
    console.error("Failed to send welcome email in Step 1:", emailErr);
  }

  return { success: true };
}

export async function registerStep2Action(data: {
  photo: string;
  marksheetLast: string;
  marksheet10: string;
  marksheet12: string;
  aadhaarFront: string;
  aadhaarBack: string;
  otherDoc1?: string;
  otherDoc2?: string;
}) {
  const session = await getCurrentUserSession();
  if (!session) throw new Error("Unauthorized");

  const { dbUser, app } = await resolveUserAndApplication(session);
  if (!app) throw new Error("Application not found");

  const [
    photoUrl,
    marksheetUrl,
    degreeUrl,
    idProofUrl,
    marksheet10Url,
    marksheet12Url,
    aadhaarBackUrl,
    otherDoc1Url,
    otherDoc2Url,
  ] = await Promise.all([
    saveUploadLocally(data.photo, "photo"),
    saveUploadLocally(data.marksheetLast, "marksheet"),
    saveUploadLocally(data.marksheet12, "degree"),
    saveUploadLocally(data.aadhaarFront, "idproof"),
    saveUploadLocally(data.marksheet10, "marksheet10"),
    saveUploadLocally(data.marksheet12, "marksheet12"),
    saveUploadLocally(data.aadhaarBack, "aadhaarback"),
    data.otherDoc1 ? saveUploadLocally(data.otherDoc1, "otherdoc1") : Promise.resolve(null),
    data.otherDoc2 ? saveUploadLocally(data.otherDoc2, "otherdoc2") : Promise.resolve(null),
  ]);

  await db.application.update({
    where: { id: app.id },
    data: {
      photoUrl,
      marksheetUrl,
      degreeUrl,
      idProofUrl,
      marksheet10Url,
      marksheet12Url,
      aadhaarBackUrl,
      otherDoc1Url,
      otherDoc2Url,
      status: "SUBMITTED"
    }
  });

  return { success: true };
}

export async function registerStep3Action(data: {
  paymentId: string;
  amount: number;
}) {
  const session = await getCurrentUserSession();
  if (!session) throw new Error("Unauthorized");

  const { dbUser, app } = await resolveUserAndApplication(session);
  if (!app) throw new Error("Application not found");

  // Create payment record
  const payment = await db.payment.create({
    data: {
      applicationId: app.id,
      razorpayOrderId: `order_${Math.random().toString(36).substr(2, 9)}`,
      razorpayPaymentId: data.paymentId,
      amount: data.amount * 100, // paise
      status: "paid",
      method: "upi",
      paidAt: new Date().toISOString(),
      feeSlipGenerated: true
    }
  });

  // Generate Fee Slip PDF buffer
  const feeSlipBuffer = await generateFeeSlip({
    fullName: app.fullName,
    fatherName: app.fatherName,
    dateOfBirth: new Date(app.dateOfBirth).toISOString(),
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
    membershipNumber: "PENDING",
    refId: app.refId || "",
    isLifetime: app.isLifetime,
    paymentId: data.paymentId,
    paymentAmount: data.amount,
    paymentDate: new Date().toISOString()
  });

  const feeSlipName = `FeeSlip_${app.id}_${Date.now()}.pdf`;
  let feeSlipPath = await safeSavePdf(Buffer.from(feeSlipBuffer), feeSlipName);

  // Generate pre-filled Notary Affidavit
  const notaryBuffer = await generateNotaryFormat({
    fullName: app.fullName,
    fatherName: app.fatherName,
    dateOfBirth: new Date(app.dateOfBirth).toISOString(),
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
    membershipNumber: "PENDING",
    refId: app.refId || ""
  });

  const notaryName = `Notary_${app.id}_${Date.now()}.pdf`;
  let notaryPath = await safeSavePdf(Buffer.from(notaryBuffer), notaryName);

  // Update application with fee receipt & notary
  await db.application.update({
    where: { id: app.id },
    data: {
      status: "EXAM_PENDING",
      feeSlipUrl: feeSlipPath,
      notaryUrl: notaryPath
    }
  });

  // Send payment email
  try {
    await sendPaymentConfirmedEmail(app.email, {
      name: app.fullName,
      amountPaid: data.amount,
      paymentId: data.paymentId,
      feeSlipBuffer: Buffer.from(feeSlipBuffer)
    });
  } catch (emailErr) {
    console.error("Failed to send payment email:", emailErr);
  }

  return { success: true };
}

export async function submitContactQueryAction(data: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}) {
  try {
    await sendContactSubmissionEmail(data);
    return { success: true };
  } catch (err: any) {
    console.error("Failed to submit contact query:", err);
    return { success: false, error: err.message || "Failed to submit ticket" };
  }
}

export async function adminSendCustomEmailAction(data: {
  recipients: string[];
  subject: string;
  bodyContent: string;
  hindiFooter?: string;
}) {
  try {
    const session = await getCurrentUserSession();
    if (!session || session.role !== "admin") {
      throw new Error("Unauthorized");
    }

    if (!data.recipients || data.recipients.length === 0) {
      return { success: false, error: "No recipients provided" };
    }
    if (!data.subject.trim()) {
      return { success: false, error: "Subject is required" };
    }
    if (!data.bodyContent.trim()) {
      return { success: false, error: "Message content is required" };
    }

    let successCount = 0;
    let failCount = 0;

    for (const email of data.recipients) {
      try {
        const res = await sendCustomEmail(email, data.subject, data.bodyContent, data.hindiFooter);
        if (res.success) {
          successCount++;
        } else {
          failCount++;
        }
      } catch (e) {
        failCount++;
      }
    }

    return { success: true, successCount, failCount };
  } catch (err: any) {
    console.error("Error in adminSendCustomEmailAction:", err);
    return { success: false, error: err.message || "An unexpected error occurred" };
  }
}

export async function adminDeleteMemberAction(userId: string) {
  try {
    const session = await getCurrentUserSession();
    if (!session || session.role !== "admin") {
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }

    const app = await db.application.findUnique({ where: { userId } });
    if (app) {
      try { await db.payment.deleteMany({ where: { applicationId: app.id } }); } catch (e) {}
      try { await db.examAttempt.deleteMany({ where: { applicationId: app.id } }); } catch (e) {}
      try { await db.application.delete({ where: { id: app.id } }); } catch (e) {}
    }

    try {
      const partner = await db.partner.findUnique({ where: { userId } });
      if (partner) {
        try { await db.partnerStudent.deleteMany({ where: { partnerId: partner.id } }); } catch (e) {}
        try { await db.partner.delete({ where: { id: partner.id } }); } catch (e) {}
      }
    } catch (e) {}

    await db.user.delete({ where: { id: userId } });

    return { success: true, message: "Member account completely deleted." };
  } catch (err: any) {
    console.error("adminDeleteMemberAction failed:", err);
    return { success: false, error: err.message || "Failed to delete member." };
  }
}

export async function adminUpdateMemberDetailsAction(data: {
  userId: string;
  fullName: string;
  fatherName?: string;
  dateOfBirth?: string;
  gender?: string;
  email: string;
  mobile: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  qualification: string;
  university?: string;
  yearOfPassing?: number;
  rollNumber?: string;
  membershipNumber?: string;
  status?: string;
  photoUrl?: string;
  degreeUrl?: string;
  marksheetUrl?: string;
  marksheet10Url?: string;
  marksheet12Url?: string;
  idProofUrl?: string;
  aadhaarBackUrl?: string;
  otherDoc1Url?: string;
}) {
  try {
    const session = await getCurrentUserSession();
    if (!session || session.role !== "admin") {
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }

    if (!data.userId || !data.fullName || !data.email || !data.mobile) {
      return { success: false, error: "User ID, Full Name, Email, and Mobile are required." };
    }

    const { mockDb } = await import("@/lib/db");

    // Safely parse date of birth
    let parsedDob = data.dateOfBirth ? new Date(data.dateOfBirth) : new Date("1995-01-01");
    if (isNaN(parsedDob.getTime())) {
      parsedDob = new Date("1995-01-01");
    }

    // 1. Update User record
    try {
      await db.user.update({
        where: { id: data.userId },
        data: {
          name: data.fullName,
          email: data.email,
          mobile: data.mobile,
        }
      });
    } catch (err) {
      console.warn("DB user update failed, trying mockDb:", err);
      await mockDb.user.update({
        where: { id: data.userId },
        data: {
          name: data.fullName,
          email: data.email,
          mobile: data.mobile,
        }
      });
    }

    // 2. Find existing application or create new one
    let existingApp = null;
    try {
      existingApp = await db.application.findUnique({ where: { userId: data.userId } });
    } catch (err) {
      console.warn("DB find application failed, trying mockDb:", err);
      existingApp = await mockDb.application.findUnique({ where: { userId: data.userId } });
    }

    const spec = findSpecializationByQualification(data.qualification);
    const updatedMembershipNo = data.membershipNumber?.trim() || existingApp?.membershipNumber || Math.floor(125000 + Math.random() * 100000).toString();
    const issueDate = existingApp?.issueDate || new Date();
    const expiryDate = existingApp?.expiryDate || new Date();
    if (!existingApp?.issueDate) {
      expiryDate.setFullYear(issueDate.getFullYear() + 5);
    }
    const refId = existingApp?.refId || await generateRefId();
    const isLifetime = existingApp?.isLifetime || false;
    const membershipType = existingApp?.membershipType || "STANDARD";

    let app;
    if (existingApp) {
      const updateData = {
        fullName: data.fullName,
        fatherName: data.fatherName ?? existingApp.fatherName,
        dateOfBirth: parsedDob,
        gender: data.gender ?? existingApp.gender,
        email: data.email,
        mobile: data.mobile,
        address: data.address ?? existingApp.address,
        city: data.city ?? existingApp.city,
        state: data.state ?? existingApp.state,
        pincode: data.pincode ?? existingApp.pincode,
        qualification: data.qualification,
        specialization: spec,
        university: data.university ?? existingApp.university,
        yearOfPassing: data.yearOfPassing ? Number(data.yearOfPassing) : existingApp.yearOfPassing,
        rollNumber: data.rollNumber ?? existingApp.rollNumber,
        membershipNumber: updatedMembershipNo,
        status: (data.status as any) ?? existingApp.status,
        photoUrl: data.photoUrl ?? existingApp.photoUrl,
        degreeUrl: data.degreeUrl ?? existingApp.degreeUrl,
        marksheetUrl: data.marksheetUrl ?? existingApp.marksheetUrl,
        marksheet10Url: data.marksheet10Url ?? existingApp.marksheet10Url,
        marksheet12Url: data.marksheet12Url ?? existingApp.marksheet12Url,
        idProofUrl: data.idProofUrl ?? existingApp.idProofUrl,
        aadhaarBackUrl: data.aadhaarBackUrl ?? existingApp.aadhaarBackUrl,
        otherDoc1Url: data.otherDoc1Url ?? existingApp.otherDoc1Url,
        reviewedAt: new Date(),
        reviewedBy: "Admin Edit & Certificate Regeneration"
      };

      try {
        app = await db.application.update({
          where: { id: existingApp.id },
          data: updateData
        });
      } catch (err) {
        console.warn("DB application update failed, updating mockDb:", err);
        app = await mockDb.application.update({
          where: { id: existingApp.id },
          data: updateData
        });
      }
    } else {
      const createData = {
        userId: data.userId,
        fullName: data.fullName,
        fatherName: data.fatherName || "",
        dateOfBirth: parsedDob,
        gender: data.gender || "Male",
        address: data.address || "",
        city: data.city || "",
        state: data.state || "",
        pincode: data.pincode || "",
        mobile: data.mobile,
        email: data.email,
        qualification: data.qualification,
        specialization: spec,
        university: data.university || "",
        yearOfPassing: data.yearOfPassing ? Number(data.yearOfPassing) : new Date().getFullYear(),
        rollNumber: data.rollNumber || null,
        membershipNumber: updatedMembershipNo,
        status: (data.status as any) || "APPROVED",
        refId,
        issueDate,
        expiryDate,
        photoUrl: data.photoUrl || null,
        degreeUrl: data.degreeUrl || null,
        marksheetUrl: data.marksheetUrl || null,
        marksheet10Url: data.marksheet10Url || null,
        marksheet12Url: data.marksheet12Url || null,
        idProofUrl: data.idProofUrl || null,
        aadhaarBackUrl: data.aadhaarBackUrl || null,
        otherDoc1Url: data.otherDoc1Url || null,
        reviewedAt: new Date(),
        reviewedBy: "Admin Edit & Certificate Creation"
      };

      try {
        app = await db.application.create({ data: createData });
      } catch (err) {
        console.warn("DB application create failed, creating mockDb:", err);
        app = await mockDb.application.create({ data: createData });
      }
    }

    // 3. RE-GENERATE CERTIFICATES (so they always match the updated details!)
    const certData = {
      fullName: data.fullName,
      fatherName: data.fatherName ?? (existingApp?.fatherName || ""),
      dateOfBirth: parsedDob.toISOString(),
      gender: data.gender ?? (existingApp?.gender || "Male"),
      address: data.address ?? (existingApp?.address || ""),
      city: data.city ?? (existingApp?.city || ""),
      state: data.state ?? (existingApp?.state || ""),
      pincode: data.pincode ?? (existingApp?.pincode || ""),
      mobile: data.mobile,
      email: data.email,
      qualification: data.qualification,
      university: data.university ?? (existingApp?.university || ""),
      yearOfPassing: data.yearOfPassing ? Number(data.yearOfPassing) : (existingApp?.yearOfPassing || new Date().getFullYear()),
      membershipNumber: updatedMembershipNo,
      refId,
      issueDate: issueDate.toISOString(),
      expiryDate: expiryDate.toISOString(),
      isLifetime,
      photoUrl: app.photoUrl
    };

    let cert1: Uint8Array | null = null;
    let cert2: Uint8Array | null = null;
    let idCard: Uint8Array | null = null;

    if (membershipType === "STUDENT") {
      try {
        cert1 = await generateStudentEnrollmentCertificate({
          ...certData,
          membershipType: "STUDENT"
        });
      } catch (err) {
        console.error("Failed to regenerate student enrollment certificate:", err);
      }
    } else {
      try {
        cert1 = await generateMembershipCertificate(certData);
      } catch (err) {
        console.error("Failed to regenerate membership certificate:", err);
      }
      try {
        cert2 = await generateRegistrationCertificate(certData);
      } catch (err) {
        console.error("Failed to regenerate registration certificate:", err);
      }
      try {
        idCard = await generateIdCard(certData);
      } catch (err) {
        console.error("Failed to regenerate ID card:", err);
      }
    }

    // Save regenerated PDF files
    let c1Path: string | null = null;
    let c2Path: string | null = null;
    let idPath: string | null = null;

    if (cert1) {
      const c1Name = `Cert1_${app.id}_${Date.now()}.pdf`;
      c1Path = await uploadToSupabase(Buffer.from(cert1), c1Name, "application/pdf");
      if (!c1Path) {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          c1Path = `/uploads/${c1Name}`;
          fs.writeFileSync(path.join(process.cwd(), "public", c1Path), Buffer.from(cert1));
        } catch (fsErr) {
          console.warn("FS write failed for cert1:", fsErr);
          c1Path = null;
        }
      }
    }

    if (cert2) {
      const c2Name = `Cert2_${app.id}_${Date.now()}.pdf`;
      c2Path = await uploadToSupabase(Buffer.from(cert2), c2Name, "application/pdf");
      if (!c2Path) {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          c2Path = `/uploads/${c2Name}`;
          fs.writeFileSync(path.join(process.cwd(), "public", c2Path), Buffer.from(cert2));
        } catch (fsErr) {
          console.warn("FS write failed for cert2:", fsErr);
          c2Path = null;
        }
      }
    }

    if (idCard) {
      const idName = `IDCard_${app.id}_${Date.now()}.pdf`;
      idPath = await uploadToSupabase(Buffer.from(idCard), idName, "application/pdf");
      if (!idPath) {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
          idPath = `/uploads/${idName}`;
          fs.writeFileSync(path.join(process.cwd(), "public", idPath), Buffer.from(idCard));
        } catch (fsErr) {
          console.warn("FS write failed for idCard:", fsErr);
          idPath = null;
        }
      }
    }

    // Update Application Record with new URLs
    const updateUrls = {
      certificate1Url: c1Path || app.certificate1Url,
      certificate2Url: c2Path || app.certificate2Url,
      idCardUrl: idPath || app.idCardUrl
    };

    try {
      await db.application.update({
        where: { id: app.id },
        data: updateUrls
      });
    } catch (err) {
      console.warn("DB update for certificate URLs failed, trying mockDb:", err);
      try {
        await mockDb.application.update({
          where: { id: app.id },
          data: updateUrls
        });
      } catch {}
    }

    return { success: true, message: "Member details updated and certificates regenerated successfully." };
  } catch (err: any) {
    console.error("adminUpdateMemberDetailsAction failed:", err);
    return { success: false, error: err.message || "Failed to update member details." };
  }
}




