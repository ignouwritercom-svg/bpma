import { getCurrentUserSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import AdminClient from "@/components/AdminClient";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getCurrentUserSession();
  
  // Guard check: Must be authenticated and have admin role
  if (!session || session.role !== "admin") {
    return (
      <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-16 px-4">
        <div className="max-w-md mx-auto card-premium p-8 bg-white text-center flex flex-col gap-4">
          <span className="text-3xl">🚫</span>
          <h2 className="text-lg font-black font-sora text-navy">Unauthorized Access</h2>
          <p className="text-xs text-grey-600 leading-relaxed font-medium">
            You do not have administrative privileges to access this area.
          </p>
          <Link href="/login" className="btn-primary text-xs py-2.5 mt-2">
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  let applications: any[] = [];
  let notices: any[] = [];
  let settings: any[] = [];
  let examQuestions: any[] = [];
  let users: any[] = [];
  let allApplications: any[] = [];
  let officialDocuments: any[] = [];
  let partners: any[] = [];
  let seoMetas: any[] = [];
  let blogs: any[] = [];
  let pages: any[] = [];
  let metrics = { totalPractitioners: 0, pendingReview: 0, totalPartners: 0 };

  // Load from primary DB (Prisma/Supabase) with per-resource fallback to local JSON
  const { mockDb } = await import("@/lib/db");

  const safeLoad = async <T,>(loader: () => Promise<T>, fallback: () => Promise<T>): Promise<T> => {
    if (process.env.USE_MOCK_DB === "true") {
      return fallback();
    }
    try {
      return await loader();
    } catch (err) {
      console.error("Database read query failed, falling back to mock:", err);
      return fallback();
    }
  };

  let partnerStudents: any[] = [];
  let partnerList: any[] = [];
  let partnerInquiries: any[] = [];

  [
    applications, notices, settings, examQuestions, users, allApplications, 
    officialDocuments, blogs, pages, partnerList, partnerStudents, seoMetas, partnerInquiries
  ] =
    await Promise.all([
      safeLoad(
        () => db.application.findMany({ where: { status: "UNDER_REVIEW" }, orderBy: { createdAt: "desc" } }),
        () => mockDb.application.findMany({ where: { status: "UNDER_REVIEW" }, orderBy: { createdAt: "desc" } })
      ),
      safeLoad(
        () => db.notice.findMany({ orderBy: { publishedAt: "desc" } }),
        () => mockDb.notice.findMany({ orderBy: { publishedAt: "desc" } })
      ),
      safeLoad(
        () => db.setting.findMany(),
        () => mockDb.setting.findMany()
      ),
      safeLoad(
        () => db.examQuestion.findMany(),
        () => mockDb.examQuestion.findMany()
      ),
      safeLoad(
        () => db.user.findMany(),
        () => mockDb.user.findMany()
      ),
      safeLoad(
        () => db.application.findMany({
          orderBy: { createdAt: "desc" }
        }),
        () => mockDb.application.findMany()
      ),
      safeLoad(
        () => db.officialDocument.findMany({ orderBy: { createdAt: "desc" } }),
        () => mockDb.officialDocument.findMany({ orderBy: { createdAt: "desc" } })
      ),
      safeLoad(
        () => db.blog.findMany({ orderBy: { createdAt: "desc" } }),
        () => mockDb.blog.findMany({ orderBy: { createdAt: "desc" } })
      ),
      safeLoad(
        () => db.page.findMany({ orderBy: { createdAt: "desc" } }),
        () => mockDb.page.findMany({ orderBy: { createdAt: "desc" } })
      ),
      safeLoad(
        () => db.partner.findMany(),
        () => mockDb.partner.findMany()
      ),
      safeLoad(
        () => db.partnerStudent.findMany(),
        () => mockDb.partnerStudent.findMany()
      ),
      safeLoad(
        () => db.seoMeta.findMany(),
        () => mockDb.seoMeta.findMany()
      ),
      safeLoad(
        () => db.partnerInquiry.findMany({ orderBy: { createdAt: "desc" } }),
        () => mockDb.partnerInquiry.findMany({ orderBy: { createdAt: "desc" } })
      )
    ]);

  if (!pages || pages.length === 0) {
    try {
      pages = await mockDb.page.findMany({ orderBy: { createdAt: "desc" } });
    } catch (e) {
      console.error("Failed to load fallback pages for admin panel:", e);
    }
  }

  if (!blogs || blogs.length === 0) {
    try {
      blogs = await mockDb.blog.findMany({ orderBy: { createdAt: "desc" } });
    } catch (e) {
      console.error("Failed to load fallback blogs for admin panel:", e);
    }
  }

  try {
    partners = partnerList.map((p: any) => ({
      ...p,
      user: users.find((u: any) => u.id === p.userId) || null,
      students: partnerStudents.filter((s: any) => s.partnerId === p.id)
    }));
    const approvedCount = allApplications.filter((a: any) => a.status === "APPROVED").length;
    const pendingCount = allApplications.filter((a: any) => a.status === "UNDER_REVIEW").length;
    const partnersCount = partnerList.length;
    metrics = { totalPractitioners: approvedCount, pendingReview: pendingCount, totalPartners: partnersCount };
  } catch (error) {
    console.error("Admin page metrics/partners DB processing error:", error);
    // Fallback metrics from local data
    metrics = {
      totalPractitioners: (allApplications as any[]).filter((a: any) => a.status === "APPROVED").length,
      pendingReview: (applications as any[]).length,
      totalPartners: 0
    };
  }

  const partnersWithDetails = partners;

  return (
    <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 flex flex-col gap-6">
        
        {/* Banner */}
        <div className="text-left border-b border-grey-200 pb-4 flex justify-between items-center">
          <div>
            <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase">
              Control Center
            </span>
            <h1 className="text-2xl font-black font-sora text-navy mt-1">
              National Membership Panel
            </h1>
            <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
              Verify credentials, manage announcements, and configure page meta
            </p>
          </div>
          
          <span className="text-[10px] bg-navy text-white font-bold px-3 py-1 rounded-full uppercase font-sora tracking-wide">
            Admin Mode
          </span>
        </div>

        {/* Client Board */}
        <AdminClient 
          applications={applications} 
          notices={notices} 
          settings={settings} 
          metrics={metrics} 
          examQuestions={examQuestions}
          users={users}
          allApplications={allApplications}
          officialDocuments={officialDocuments}
          partners={partnersWithDetails}
          partnerInquiries={partnerInquiries}
          seoMetas={seoMetas}
          blogs={blogs}
          pages={pages}
        />
      </div>
    </div>
  );
}
