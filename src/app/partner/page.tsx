import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import PartnerClient from "@/components/PartnerClient";
import Link from "next/link";
import { getCoursesAction } from "@/app/actions";
import { getAllUniqueCourses } from "@/lib/courses";

export const dynamic = "force-dynamic";

export default async function PartnerDashboardPage() {
  const session = await getCurrentUserSession();
  
  // Guard check: Must be authenticated and have partner role
  if (!session || session.role !== "partner") {
    return (
      <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-16 px-4">
        <div className="max-w-md mx-auto card-premium p-8 bg-white text-center flex flex-col gap-4">
          <span className="text-3xl">🚫</span>
          <h2 className="text-lg font-black font-sora text-navy">Unauthorized Access</h2>
          <p className="text-xs text-grey-600 leading-relaxed font-medium">
            You do not have partner credentials to access this area.
          </p>
          <div className="flex flex-col gap-2 mt-2">
            <Link href="/apply-partner" className="bg-[#D4AF37] hover:bg-[#c29e2e] text-black font-sora font-extrabold text-xs py-2.5 rounded-lg shadow-sm transition-all uppercase tracking-wider">
              [ Apply for BPMA Partnership ]
            </Link>
            <Link href="/login" className="btn-primary text-xs py-2.5">
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Resolve user details robustly to ensure we have the database ID
  const { dbUser } = await resolveUserAndApplication(session);

  if (!dbUser) {
    return <div className="p-8 text-center text-xs font-bold text-red">Database Connection Error. Please verify your prisma service.</div>;
  }

  // Fetch partner entity linked to this user's ID
  let partner = await db.partner.findFirst({
    where: { userId: dbUser.id }
  });

  // Fallback: If not found, create a demo partner record so development is smooth
  if (!partner) {
    try {
      partner = await db.partner.create({
        data: {
          userId: dbUser.id,
          referralCode: "BPMA-INST-DEL-01",
          organizationName: "Delhi Institute of Physiotherapy & Rehab Sciences",
          type: "institute",
          state: "Delhi"
        }
      });
    } catch (err) {
      console.error("Failed to auto-create demo partner:", err);
      return <div className="p-8 text-center text-xs font-bold text-red">Database Connection Error. Please verify your prisma service.</div>;
    }
  }

  // Fetch all students roster linked to this partner
  const students = await db.partnerStudent.findMany({
    where: { partnerId: partner.id },
    orderBy: { studentName: "asc" }
  });

  // Fetch settings for courses dynamically
  const dbCourses = await getCoursesAction();
  const staticCourses = getAllUniqueCourses();
  const courses = dbCourses || staticCourses;

  return (
    <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 flex flex-col gap-6">
        
        {/* Banner */}
        <div className="text-left border-b border-grey-200 pb-4 flex justify-between items-center">
          <div>
            <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase">
              Affiliate Desk
            </span>
            <h1 className="text-2xl font-black font-sora text-navy mt-1">
              {partner.organizationName.toUpperCase()}
            </h1>
            <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
              Partner Code: {partner.referralCode}  |  State: {partner.state}
            </p>
          </div>
          
          <span className="text-[10px] bg-teal text-white font-bold px-3 py-1 rounded-full uppercase font-sora tracking-wide">
            Affiliate Partner
          </span>
        </div>

        {/* Client Board */}
        <PartnerClient 
          students={students} 
          partnerId={partner.id} 
          partnerCode={partner.referralCode}
          instituteName={partner.organizationName}
          courses={courses}
        />

      </div>
    </div>
  );
}
