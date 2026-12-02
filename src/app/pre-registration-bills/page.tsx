import { db } from "@/lib/db";
import DocumentClientList from "./DocumentClientList";
import { FileText, BookOpen } from "lucide-react";
import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePageMetadata("pre-registration-bills", {
    title: "Pre-Membership Bills & Directives | BPMA",
    description: "Official documents library including pre-membership bills, clinical directives, and course syllabi of Bhartiye Physiotherapy Medical Association.",
    path: "/pre-registration-bills"
  });
}

export default async function PreRegistrationBillsPage() {
  let documents: any[] = [];
  try {
    documents = await db.officialDocument.findMany({
      orderBy: { createdAt: "desc" }
    });
  } catch (err) {
    console.error("Failed to fetch official documents:", err);
  }

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      <JsonLd pageKey="pre-registration-bills" />
      
      {/* Header Banner */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-3 relative z-10">
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">Pre-Membership Bills & Directives</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase font-sora">पूर्व-सदस्यता विधेयक, पाठ्यक्रम और नैदानिक दिशानिर्देश</p>
        </div>
      </section>

      {/* Library Content */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col gap-8 text-left">
        
        <div>
          <h2 className="text-xl font-black font-sora text-[#0F2B5C] uppercase tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#1A3A8F] shrink-0" />
            Official Document Library
          </h2>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1.5 pl-0.5">Legislation, syllabus standards, and regulations library</p>
        </div>

        {documents.length === 0 ? (
          <div className="card-premium p-10 text-center bg-white border border-slate-200 rounded-2xl shadow-sm">
            <FileText className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-600">No documents available at this moment.</p>
          </div>
        ) : (
          <DocumentClientList documents={documents} />
        )}

      </section>

    </div>
  );
}
