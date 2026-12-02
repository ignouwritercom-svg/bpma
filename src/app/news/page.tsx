import { db } from "@/lib/db";
import { 
  AlertTriangle, 
  Megaphone, 
  Calendar, 
  FileText, 
  Scale, 
  Sparkles, 
  Volume2 
} from "lucide-react";
import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePageMetadata("news", {
    title: "News, Notices & Circulars | BPMA India",
    description: "Official notifications, alerts, board decisions, and general news circulars published by the Bhartiye Physiotherapy Medical Association.",
    path: "/news"
  });
}

export default async function NewsPage() {
  const formatText = (text: string | null | undefined) => {
    if (!text) return "";
    const parts = text.split("*");
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return (
          <strong key={index} className="font-extrabold text-[#0f2b5c] bg-blue-50 px-1 py-0.5 rounded">
            {part}
          </strong>
        );
      }
      return part;
    });
  };

  let notices: any[] = [];
  try {
    notices = await db.notice.findMany({
      where: { isActive: true },
      orderBy: { publishedAt: "desc" }
    });
  } catch (err) {
    console.error("Failed to query notices:", err);
  }

  // Fallbacks if empty
  if (notices.length === 0) {
    notices = [
      {
        id: "1",
        title: "Online Membership & Verification Portal Launched",
        titleHindi: "ऑनलाइन सदस्यता और सत्यापन पोर्टल का शुभारंभ",
        content: "We are proud to introduce our centralized online portal. BPT graduates can now submit details, clear their MCQ exam, pay fees, and access certificates securely.",
        type: "general",
        publishedAt: new Date().toISOString()
      },
      {
        id: "2",
        title: "⚠️ ALERT: Fraudulent Membership Agencies Warning",
        titleHindi: "⚠️ नकली सदस्यता एजेंसियों से सावधान रहने की चेतावनी",
        content: "It has come to our attention that several fake websites are offering quick BPMA memberships. Please note that bpma.org.in is the ONLY verified portal. Do not wire money to any individual bank account.",
        type: "urgent",
        publishedAt: new Date().toISOString()
      }
    ];
  }

  const general = notices.filter(n => n.type === "general");
  const urgent = notices.filter(n => n.type === "urgent");

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      <JsonLd pageKey="news" />
      
      {/* Header Banner */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-3 relative z-10">
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">News, Notices & Circulars</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase">परिषद के आधिकारिक समाचार, सूचनाएं और परिपत्र</p>
        </div>
      </section>

      {/* Main Listing Section */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid grid-cols-1 md:grid-cols-12 gap-8 text-left">
        
        {/* Left Col (8/12) - Main Feed */}
        <div className="md:col-span-8 flex flex-col gap-6">
          <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
            <h2 className="text-lg font-black font-sora text-[#0F2B5C] uppercase tracking-tight flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#1A3A8F] shrink-0" />
              Active Circulars
            </h2>
            <span className="text-xs font-bold text-slate-500 font-mono bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">{notices.length} Published</span>
          </div>

          <div className="flex flex-col gap-6">
            {notices.map((notice) => (
              <div 
                key={notice.id} 
                className={`card-premium p-6 border-l-4 bg-white hover:shadow-lg transition-all duration-300 ${
                  notice.type === "urgent" 
                    ? "border-l-[#C0392B] bg-red-50/10 hover:border-l-red-700" 
                    : "border-l-[#1A3A8F] hover:border-l-blue-800"
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider mb-3">
                  <span className={`flex items-center gap-1.5 ${notice.type === "urgent" ? "text-[#C0392B]" : "text-[#1A3A8F]"}`}>
                    {notice.type === "urgent" ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#C0392B]" />
                    ) : (
                      <Megaphone className="w-3.5 h-3.5 text-[#1A3A8F]" />
                    )}
                    {notice.type === "urgent" ? "Urgent Alert / महत्वपूर्ण सूचना" : "Council Announcement / परिषद घोषणा"}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1 font-semibold">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {new Date(notice.publishedAt).toLocaleDateString("en-IN")}
                  </span>
                </div>

                <h3 className="text-base font-extrabold font-sora text-slate-800 leading-snug">
                  {notice.title.replace("⚠️ ALERT: ", "").replace("⚠️", "")}
                </h3>
                {notice.titleHindi && (
                  <h4 className="text-xs font-bold font-sora text-[#0D7377] mt-1.5 leading-snug">
                    {notice.titleHindi.replace("⚠️ ", "").replace("⚠️", "")}
                  </h4>
                )}

                <div className="h-px bg-slate-100 my-4"></div>

                <p className="text-xs md:text-sm text-slate-600 leading-relaxed font-medium whitespace-pre-line">
                  {formatText(notice.content)}
                </p>
                {notice.contentHindi && (
                  <p className="text-xs md:text-sm text-slate-500 font-semibold italic border-t border-dashed border-slate-200 pt-3 mt-3 whitespace-pre-line">
                    {formatText(notice.contentHindi)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Col (4/12) - Side Panel Warnings */}
        <div className="md:col-span-4 flex flex-col gap-6">
          
          {/* Urgent Notices Quick-List */}
          {urgent.length > 0 && (
            <div className="card-premium p-6 border border-dashed border-[#C0392B]/30 bg-red-50/20 flex flex-col gap-4 shadow-sm">
              <h3 className="text-xs font-black font-sora text-[#C0392B] uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#C0392B]" /> Critical Bulletins
              </h3>
              <ul className="text-xs text-slate-700 font-bold flex flex-col gap-3">
                {urgent.map((un) => (
                  <li key={un.id} className="leading-snug flex items-start gap-1">
                    <span className="text-[#C0392B] mt-0.5">•</span>
                    <span className="hover:underline cursor-pointer">{un.title.replace("⚠️ ALERT: ", "").replace("⚠️", "")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Legal Compliance Box */}
          <div className="card-premium p-6 bg-white border border-slate-200 flex flex-col gap-3 shadow-sm">
            <h3 className="text-xs font-black font-sora text-[#0F2B5C] uppercase tracking-wider flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#1A3A8F]" />
              Legal Compliance
            </h3>
            <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
              Circulars published on this page represent the official standing and decisions of the Bhartiye Physiotherapy Medical Association Verification Board. All registered members are expected to comply with new guidelines.
            </p>
          </div>

        </div>

      </section>

    </div>
  );
}
