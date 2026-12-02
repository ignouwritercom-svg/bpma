import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import ApplicationForm from "@/components/ApplicationForm";
import Link from "next/link";
import { getCoursesAction, getCoursePricesAction } from "@/app/actions";
import { getAllUniqueCourses } from "@/lib/courses";

export const dynamic = "force-dynamic";

export default async function EditApplicationPage() {
  const session = await getCurrentUserSession();
  if (!session) {
    redirect("/login");
  }

  // Fetch application details robustly
  const { dbUser, app } = await resolveUserAndApplication(session);

  // Safeguard: Check if application is editable (unless it is verified/approved by the admin)
  const isEditable = !app || app.status !== "APPROVED";
  if (!isEditable) {
    return (
      <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-16 px-4">
        <div className="max-w-md mx-auto card-premium p-8 bg-white text-center flex flex-col gap-4">
          <span className="text-3xl">🔒</span>
          <h2 className="text-lg font-black font-sora text-navy">Application Locked</h2>
          <p className="text-xs text-grey-600 leading-relaxed font-medium">
            Your application has already been submitted and is currently in status: <strong className="text-navy">{app?.status}</strong>. You cannot edit any fields at this stage.
          </p>
          <Link href="/dashboard" className="btn-primary text-xs py-2.5 mt-2">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Cast model data to match component expectations (or blank defaults for new users)
  const initialData = {
    id: app?.id || "",
    fullName: app?.fullName || dbUser?.name || "",
    fatherName: app?.fatherName || "",
    dateOfBirth: app?.dateOfBirth ? new Date(app.dateOfBirth).toISOString() : "",
    gender: app?.gender || "Male",
    address: app?.address || "",
    city: app?.city || "",
    state: app?.state || "",
    pincode: app?.pincode || "",
    mobile: app?.mobile || dbUser?.mobile || "",
    email: app?.email || session?.email || "",
    qualification: app?.qualification || "BPT",
    university: app?.university || "",
    yearOfPassing: app?.yearOfPassing || new Date().getFullYear(),
    rollNumber: app?.rollNumber || "",
    previousRegNo: app?.previousRegNo || "",
    membershipType: app?.membershipType || "PRACTITIONER",
    isLifetime: app?.isLifetime || false,
    photoUrl: app?.photoUrl || null,
    degreeUrl: app?.degreeUrl || null,
    marksheetUrl: app?.marksheetUrl || null,
    idProofUrl: app?.idProofUrl || null,
    marksheet10Url: app?.marksheet10Url || null,
    marksheet12Url: app?.marksheet12Url || null,
    aadhaarBackUrl: app?.aadhaarBackUrl || null,
  };

  // Fetch settings for courses, prices, and addon in a single query
  const settings = await db.setting.findMany();
  
  const courseListSetting = settings.find(s => s.key === "course_list");
  let dbCourses = null;
  if (courseListSetting && courseListSetting.value) {
    try {
      dbCourses = JSON.parse(courseListSetting.value);
    } catch (e) {
      console.error("Failed to parse course_list setting:", e);
    }
  }
  const staticCourses = getAllUniqueCourses();
  const courses = dbCourses || staticCourses;

  const coursePricesSetting = settings.find(s => s.key === "course_prices");
  let prices = {};
  if (coursePricesSetting && coursePricesSetting.value) {
    try {
      prices = JSON.parse(coursePricesSetting.value);
    } catch (e) {
      console.error("Failed to parse course_prices setting:", e);
    }
  }
  
  const lifetimeAddonSetting = settings.find(s => s.key === "lifetime_addon");
  const lifetimeAddon = lifetimeAddonSetting ? Number(lifetimeAddonSetting.value) : 5000;

  return (
    <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-10">
      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-6">
        
        {/* Banner */}
        <div className="text-left">
          <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase">
            Enrollment Wizard
          </span>
          <h1 className="text-2xl font-black font-sora text-navy mt-1">
            Complete Council Membership
          </h1>
          <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
            Fill academic credentials and upload certificates
          </p>
        </div>

        {/* Form component */}
        <ApplicationForm 
          initialData={initialData} 
          courses={courses}
          prices={prices}
          lifetimeAddon={lifetimeAddon}
        />

      </div>
    </div>
  );
}
