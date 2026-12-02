import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import NotaryUploadClient from "@/components/NotaryUploadClient";
import PasswordUpdateClient from "@/components/PasswordUpdateClient";

import { isDiploma, formatNameWithDegreeRules } from "@/lib/courses";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCurrentUserSession();
  if (!session) {
    redirect("/login");
  }

  // Resolve user and application details robustly
  const { dbUser, app } = await resolveUserAndApplication(session);

  if (!app) {
    // If the database connection failed or user is not in database
    if (!dbUser) {
      return (
        <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-16 px-4">
          <div className="max-w-md mx-auto card-premium p-8 bg-white text-center flex flex-col gap-4">
            <span className="text-3xl">⚠️</span>
            <h2 className="text-lg font-black font-sora text-navy">Connection Error</h2>
            <p className="text-xs text-grey-600 leading-relaxed font-medium">
              We are having trouble connecting to the database server. Please check your internet connection or try again in a few minutes.
            </p>
            <a href="/dashboard" className="btn-primary text-center text-xs py-2.5 mt-2">
              Retry Connection
            </a>
          </div>
        </div>
      );
    }
    // If user is a partner or admin, redirect accordingly
    if (dbUser.role === "admin") redirect("/admin");
    if (dbUser.role === "partner") redirect("/partner");
    // Practitioner with no application — send them to the application form
    redirect("/dashboard/application");
  }

  // Map progress bar steps
  const steps = [
    { label: "Fill Form", active: ["DRAFT", "SUBMITTED", "EXAM_PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED"].includes(app.status) && app.status !== "DRAFT" },
    { label: "Fee Payment", active: ["EXAM_PENDING", "UNDER_REVIEW", "APPROVED"].includes(app.status) },
    { label: "MCQ Exam", active: ["UNDER_REVIEW", "APPROVED"].includes(app.status) && app.examPassed === true },
    { label: "Verification", active: app.status === "APPROVED" }
  ];

  const currentStepIndex = steps.filter(s => s.active).length;

  const greeting = `Welcome, ${formatNameWithDegreeRules(app.fullName, app.qualification).toUpperCase()}`;

  return (
    <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 flex flex-col gap-8">
        
        {/* Welcome card */}
        <div className="card-premium p-6 md:p-8 bg-white border-t-4 border-t-navy flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-left">
          <div>
            <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase">
              Practitioner Profile
            </span>
            <h1 className="text-xl md:text-2xl font-black font-sora text-navy mt-1">
              {greeting}
            </h1>
            <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
              Membership No: {app.membershipNumber || "Pending"}
            </p>
          </div>
          
          <div className="flex flex-col sm:items-end">
            <span className="text-[9px] text-grey-600 font-bold uppercase">Membership Status</span>
            <span className={`text-[10px] font-black px-3 py-1 rounded border uppercase tracking-wider mt-1 ${
              app.status === "APPROVED" 
                ? "bg-green text-white border-green" 
                : app.status === "REJECTED" 
                ? "bg-red text-white border-red" 
                : "bg-gold/20 text-gold border-gold/30"
            }`}>
              {app.status}
            </span>
          </div>
        </div>

        {/* Horizontal Progress Steps */}
        <div className="card-premium p-6 bg-white text-left flex flex-col gap-4">
          <h2 className="text-xs font-black font-sora text-grey-800 uppercase tracking-wider">Enrollment Progress</h2>
          <div className="grid grid-cols-4 gap-2 relative">
            {steps.map((st, idx) => (
              <div key={idx} className="flex flex-col gap-2">
                <div className={`h-2.5 rounded-full ${st.active ? "bg-navy" : "bg-grey-200"}`}></div>
                <span className={`text-[9px] font-bold uppercase tracking-tight text-center ${
                  st.active ? "text-navy" : "text-grey-400"
                }`}>
                  {st.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Context Card based on status */}
        <div className="card-premium p-6 md:p-8 bg-white flex flex-col gap-6 text-left">
          <h2 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Active Actions & Notices</h2>

          {/* DRAFT */}
          {app.status === "DRAFT" && (
            <div className="flex flex-col gap-4">
              <p className="text-xs md:text-sm text-grey-600 leading-relaxed font-medium">
                Your application draft is currently incomplete. Please navigate to the application editor to fill out your academic credentials, select your membership package, and upload support documents (degree, marksheet, photo, id proof).
              </p>
              <Link href="/dashboard/application" className="btn-primary w-fit text-xs px-6 py-2.5">
                Complete Application Form →
              </Link>
            </div>
          )}

          {/* REJECTED */}
          {app.status === "REJECTED" && (
            <div className="flex flex-col gap-4">
              <div className="p-4 border-l-4 border-l-red bg-red/5 text-xs text-red font-semibold leading-relaxed">
                <strong>Rejection Reason / Required Action:</strong><br/>
                {app.adminNote || "Please upload a clearer copy of your degree certificate and marksheet."}
              </div>
              <p className="text-xs text-grey-600 leading-relaxed font-medium">
                Please correct your application steps or upload the requested verification documents.
              </p>
              <Link href="/dashboard/application" className="btn-primary w-fit text-xs px-6 py-2.5 bg-red hover:bg-red/90 border-red">
                Correct Documents Step →
              </Link>
            </div>
          )}

          {/* SUBMITTED */}
          {app.status === "SUBMITTED" && (
            <div className="flex flex-col gap-4">
              <p className="text-xs md:text-sm text-grey-600 leading-relaxed font-medium">
                Your application has been received. To proceed with the eligibility examination and board review, please complete your membership fee payment.
              </p>
              <div className="grid grid-cols-2 gap-4 text-xs font-bold text-grey-800 bg-grey-50 p-4 rounded-lg border border-grey-200 w-fit">
                <div>Selected Package:</div>
                <div className="text-navy">{app.membershipType} Practitioner</div>
                <div>Lifetime Addon:</div>
                <div className="text-navy">{app.isLifetime ? "YES (+₹5,000)" : "NO"}</div>
              </div>
              <Link href="/dashboard/payment" className="btn-primary w-fit text-xs px-6 py-2.5">
                Proceed to Payment Desk →
              </Link>
            </div>
          )}

          {/* EXAM_PENDING */}
          {app.status === "EXAM_PENDING" && (
            <div className="flex flex-col gap-4">
              <p className="text-xs md:text-sm text-grey-600 leading-relaxed font-medium">
                Fee receipt generated successfully ✅. You are now eligible to take the online BPMA MCQ Eligibility Examination. The exam consists of 30 questions, has a 30-minute timer, and requires a minimum of 60% (18/30) to pass.
              </p>
              
              <div className="flex flex-wrap gap-3">
                <Link href="/dashboard/exam" className="btn-primary text-xs px-6 py-2.5">
                  Start Online Eligibility Exam ⏱️
                </Link>
                {app.feeSlipUrl && (
                  <a href={app.feeSlipUrl} download className="btn-secondary text-xs px-6 py-2.5 flex items-center gap-1">
                    Download Payment Receipt 📥
                  </a>
                )}
              </div>
            </div>
          )}

          {/* UNDER_REVIEW */}
          {app.status === "UNDER_REVIEW" && (
            <div className="flex flex-col gap-4">
              <p className="text-xs md:text-sm text-grey-600 leading-relaxed font-medium">
                Congratulations on passing the eligibility MCQ examination! Your application and academic documents have been successfully queued for Central Verification Board review.
              </p>
              <div className="p-4 border border-gold/30 bg-gold/5 text-xs text-grey-800 font-semibold leading-relaxed rounded-lg">
                📋 <strong>Timeline Notice:</strong> Standard verification takes up to 15 working days. You will receive an automated email notification once the registry officer approves your membership.
              </div>
              <div className="flex gap-3">
                {app.feeSlipUrl && (
                  <a href={app.feeSlipUrl} download className="btn-secondary text-xs px-5 py-2.5">
                    Download Payment Receipt
                  </a>
                )}
                {app.notaryUrl && (
                  <a href="/Notary.docx" download className="btn-secondary text-xs px-5 py-2.5">
                    Download Pre-Filled Notary Form
                  </a>
                )}
              </div>
            </div>
          )}

          {/* APPROVED */}
          {app.status === "APPROVED" && (
            <div className="flex flex-col gap-6">
              <p className="text-xs md:text-sm text-grey-600 leading-relaxed font-medium">
                Your BPT membership is officially ACTIVE and verified ✅. Your credentials have been synchronized with the DigiLocker repository.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold text-grey-800 bg-grey-50 p-5 rounded-lg border border-grey-200">
                <div className="flex flex-col">
                  <span>Membership Number</span>
                  <span className="font-mono text-gold text-base font-black tracking-wide mt-1">#{app.membershipNumber}</span>
                </div>
                <div className="flex flex-col">
                  <span>Valid Period</span>
                  <span className="text-navy text-xs mt-1.5 font-bold">
                    {app.issueDate ? new Date(app.issueDate).toLocaleDateString("en-IN") : ""} to {app.expiryDate ? new Date(app.expiryDate).toLocaleDateString("en-IN") : ""}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-black font-sora text-grey-800 uppercase tracking-wider mb-3">Download Documents</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {app.certificate1Url && (
                    <a href={app.certificate1Url} download className="bg-white border border-grey-300 text-navy hover:bg-grey-50 text-center py-2.5 rounded-lg text-xs font-bold font-sora shadow-sm transition-colors">
                      Membership Certificate 📄
                    </a>
                  )}
                  {app.certificate2Url && (
                    <a href={app.certificate2Url} download className="bg-white border border-grey-300 text-navy hover:bg-grey-50 text-center py-2.5 rounded-lg text-xs font-bold font-sora shadow-sm transition-colors">
                      Practitioner Certificate 📄
                    </a>
                  )}
                  {app.idCardUrl && (
                    <a href={app.idCardUrl} download className="bg-white border border-grey-300 text-navy hover:bg-grey-50 text-center py-2.5 rounded-lg text-xs font-bold font-sora shadow-sm transition-colors">
                      Member ID Card (PDF) 💳
                    </a>
                  )}
                  {app.feeSlipUrl && (
                    <a href={app.feeSlipUrl} download className="bg-white border border-grey-300 text-navy hover:bg-grey-50 text-center py-2.5 rounded-lg text-xs font-bold font-sora shadow-sm transition-colors">
                      Payment Fee Receipt 🧾
                    </a>
                  )}
                  {app.notaryUrl && (
                    <a href="/Notary.docx" download className="bg-white border border-grey-300 text-navy hover:bg-grey-50 text-center py-2.5 rounded-lg text-xs font-bold font-sora shadow-sm transition-colors">
                      Notary Affidavit Form ⚖️
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

        {app.notaryUrl && (
          <NotaryUploadClient 
            applicationId={app.id} 
            initialUploadedNotaryUrl={app.uploadedNotaryUrl || null} 
            initialNotaryUrl={app.notaryUrl || null}
          />
        )}

        {/* Application Details Card */}
        <div className="card-premium p-6 md:p-8 bg-white text-left flex flex-col gap-6">
          <div className="flex justify-between items-center border-b border-grey-200 pb-3">
            <div>
              <h2 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Your Filled Credentials</h2>
              <p className="text-[10px] text-grey-500 font-semibold uppercase tracking-wider mt-0.5">Academic & Personal details on file</p>
            </div>
            {app.status !== "APPROVED" ? (
              <Link 
                href="/dashboard/application" 
                className="px-4 py-2 border border-teal text-teal hover:bg-teal/5 text-xs font-bold font-sora rounded-lg transition-colors cursor-pointer"
              >
                ✏️ Edit Details
              </Link>
            ) : (
              <span className="text-[10px] font-bold bg-green/10 text-green border border-green/20 px-3 py-1.5 rounded-lg flex items-center gap-1">
                🔒 Verified & Locked
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs font-semibold text-grey-700">
            {/* Column 1: Personal Details */}
            <div className="flex flex-col gap-3">
              <h3 className="text-[10px] font-black font-sora text-grey-400 uppercase tracking-wider">Personal details</h3>
              <div className="grid grid-cols-3 gap-y-2">
                <div className="text-grey-400">Full Name:</div>
                <div className="col-span-2 text-navy font-bold">{app.fullName}</div>

                <div className="text-grey-400">Father Name:</div>
                <div className="col-span-2 text-grey-800">{app.fatherName || "—"}</div>

                <div className="text-grey-400">Date of Birth:</div>
                <div className="col-span-2 text-grey-800">
                  {app.dateOfBirth ? new Date(app.dateOfBirth).toLocaleDateString("en-IN") : "—"}
                </div>

                <div className="text-grey-400">Gender:</div>
                <div className="col-span-2 text-grey-800">{app.gender || "—"}</div>

                <div className="text-grey-400">Contact Email:</div>
                <div className="col-span-2 text-grey-800 break-all">{app.email}</div>

                <div className="text-grey-400">Contact Mobile:</div>
                <div className="col-span-2 text-grey-800">{app.mobile}</div>

                <div className="text-grey-400">Full Address:</div>
                <div className="col-span-2 text-grey-800">
                  {app.address ? `${app.address}, ${app.city}, ${app.state} - ${app.pincode}` : "—"}
                </div>
              </div>
            </div>

            {/* Column 2: Academic & Membership */}
            <div className="flex flex-col gap-3">
              <h3 className="text-[10px] font-black font-sora text-grey-400 uppercase tracking-wider">Academic & Membership</h3>
              <div className="grid grid-cols-3 gap-y-2">
                <div className="text-grey-400">Degree:</div>
                <div className="col-span-2 text-grey-800">{app.qualification || "—"}</div>

                <div className="text-grey-400">University:</div>
                <div className="col-span-2 text-grey-800">{app.university || "—"}</div>

                <div className="text-grey-400">Year of Passing:</div>
                <div className="col-span-2 text-grey-800">{app.yearOfPassing || "—"}</div>

                <div className="text-grey-400">Roll/Reg No:</div>
                <div className="col-span-2 text-grey-800 font-mono">{app.rollNumber || "—"}</div>

                <div className="text-grey-400">Prev Reg No:</div>
                <div className="col-span-2 text-grey-800">{app.previousRegNo || "None"}</div>

                <div className="text-grey-400">Role/Package:</div>
                <div className="col-span-2 text-navy font-bold uppercase">{app.membershipType} Practitioner</div>

                <div className="text-grey-400">Lifetime Option:</div>
                <div className="col-span-2 text-grey-800">{app.isLifetime ? "YES" : "NO"}</div>
              </div>
            </div>
          </div>

          {/* Uploaded Documents List */}
          <div className="border-t border-grey-100 pt-4 flex flex-col gap-3">
            <h3 className="text-[10px] font-black font-sora text-grey-400 uppercase tracking-wider">Uploaded Support Files</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {app.photoUrl ? (
                <a 
                  href={app.photoUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="bg-grey-50 border border-grey-200 hover:border-teal rounded-lg p-3 text-center transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <span className="text-xl">📸</span>
                  <span className="text-[10px] font-bold text-grey-800">Passport Photo</span>
                </a>
              ) : (
                <div className="bg-grey-50/50 border border-dashed border-grey-200 rounded-lg p-3 text-center text-[10px] text-grey-400 font-semibold">
                  Photo Missing
                </div>
              )}

              {app.degreeUrl ? (
                <a 
                  href={app.degreeUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="bg-grey-50 border border-grey-200 hover:border-teal rounded-lg p-3 text-center transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <span className="text-xl">🎓</span>
                  <span className="text-[10px] font-bold text-grey-800">BPT Degree</span>
                </a>
              ) : (
                <div className="bg-grey-50/50 border border-dashed border-grey-200 rounded-lg p-3 text-center text-[10px] text-grey-400 font-semibold">
                  Degree Missing
                </div>
              )}

              {app.marksheetUrl ? (
                <a 
                  href={app.marksheetUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="bg-grey-50 border border-grey-200 hover:border-teal rounded-lg p-3 text-center transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <span className="text-xl">📊</span>
                  <span className="text-[10px] font-bold text-grey-800">Degree Marksheet</span>
                </a>
              ) : (
                <div className="bg-grey-50/50 border border-dashed border-grey-200 rounded-lg p-3 text-center text-[10px] text-grey-400 font-semibold">
                  Marksheet Missing
                </div>
              )}

              {app.idProofUrl ? (
                <a 
                  href={app.idProofUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="bg-grey-50 border border-grey-200 hover:border-teal rounded-lg p-3 text-center transition-colors flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <span className="text-xl">🆔</span>
                  <span className="text-[10px] font-bold text-grey-800">Aadhaar/ID Proof</span>
                </a>
              ) : (
                <div className="bg-grey-50/50 border border-dashed border-grey-200 rounded-lg p-3 text-center text-[10px] text-grey-400 font-semibold">
                  ID Proof Missing
                </div>
              )}
            </div>
          </div>
        </div>

        <PasswordUpdateClient 
          initialHasPassword={!!dbUser?.password} 
          currentMobile={dbUser?.mobile || ""} 
        />

      </div>
    </div>
  );
}
