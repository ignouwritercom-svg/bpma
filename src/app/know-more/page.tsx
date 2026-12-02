import { db, mockDb } from "@/lib/db";
import Link from "next/link";
import { FileText, ChevronRight } from "lucide-react";
import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePageMetadata("know-more", {
    title: "Know More | BPMA Information & Resources",
    description: "Explore the Bhartiye Physiotherapy Medical Association's official committees, ethical guidelines, academic standards, and custom dynamic pages.",
    path: "/know-more"
  });
}

export default async function KnowMorePage() {
  let pages: any[] = [];
  try {
    const dbPages = await db.page.findMany();
    pages = (dbPages || []).filter((p: any) => p.isActive);
  } catch (err) {
    console.error("Failed to fetch custom pages:", err);
  }

  // Fallback to mockDb pages if primary database contains no entries
  if (pages.length === 0) {
    try {
      const mockPages = await mockDb.page.findMany();
      pages = (mockPages || []).filter((p: any) => p.isActive);
    } catch (mockErr) {
      console.error("Failed to fetch mock pages fallback:", mockErr);
    }
  }

  return (
    <div className="w-full bg-slate-50/50 flex flex-col font-dm-sans min-h-screen">
      <JsonLd pageKey="know-more" />
      
      {/* Header Banner */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-3 relative z-10">
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">Know More</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase font-sora">
            Official Information, Guidelines & Academic Standards
          </p>
        </div>
      </section>

      {/* Pages Content */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col gap-8 text-left">
        <div>
          <h2 className="text-xl font-black font-sora text-[#0F2B5C] uppercase tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#1A3A8F] shrink-0" />
            Official Resources & Information
          </h2>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1.5 pl-0.5">
            Select a document or topic below to view full details and council compliance guidelines.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pages.map((p) => (
            <Link 
              key={p.id} 
              href={`/${p.slug}`}
              className="card-premium p-6 bg-white border border-slate-200 hover:border-[#D4AF37] hover:shadow-lg transition-all duration-300 group flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-black font-sora text-[#C8992A] uppercase tracking-wider bg-amber-50 px-2.5 py-1 rounded-md border border-amber-100/60 inline-block mb-3">
                  {p.category || "General Resource"}
                </span>
                <h3 className="text-lg font-black font-sora text-slate-800 group-hover:text-[#1A3A8F] transition-colors leading-snug">
                  {p.title}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-2 line-clamp-2 leading-relaxed">
                  {p.seoDescription || "Read council documentation and official regulatory policies."}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-center text-xs font-bold font-sora text-[#1A3A8F] group-hover:translate-x-1 transition-transform">
                <span>View Full Page</span>
                <ChevronRight className="w-4 h-4 text-[#D4AF37]" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
