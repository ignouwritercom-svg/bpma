import { db } from "@/lib/db";
import Link from "next/link";
import { 
  ShieldCheck, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  FileText, 
  CreditCard, 
  User, 
  Calendar, 
  Award, 
  Download, 
  BookOpen,
  ArrowRight
} from "lucide-react";
import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePageMetadata("verify", {
    title: "Verify Practitioner Registry | BPMA India",
    description: "Verify the council membership status, certificate validity, and credentials of physiotherapy practitioners in India.",
    path: "/verify"
  });
}

interface VerifyPageProps {
  searchParams: Promise<{ query?: string; refId?: string; membershipNumber?: string }>;
}

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const resolvedSearchParams = await searchParams;
  const searchVal = resolvedSearchParams.query || resolvedSearchParams.refId || resolvedSearchParams.membershipNumber || "";

  let practitioner: any = null;
  let hasSearched = false;
  let errorMsg = "";

  if (searchVal) {
    hasSearched = true;
    const cleanSearch = searchVal.trim().replace(/^#/, "");
    try {
      // Find matching practitioner by membershipNumber, refId, id, mobile or email
      practitioner = await db.application.findFirst({
        where: {
          OR: [
            { membershipNumber: { equals: cleanSearch, mode: "insensitive" } },
            { refId: { equals: cleanSearch, mode: "insensitive" } },
            { id: { equals: cleanSearch } },
            { mobile: { equals: cleanSearch } },
            { email: { equals: cleanSearch, mode: "insensitive" } }
          ]
        }
      });
      if (!practitioner) {
        errorMsg = `Verification Failed: No council membership record found for "${searchVal}".`;
      }
    } catch (err) {
      console.error("Verification query error:", err);
      errorMsg = "An error occurred during database verification. Please try again later.";
    }
  }

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      <JsonLd pageKey="verify" />
      
      {/* Header Banner */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-3 relative z-10">
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">Verify Practitioner Registry</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase">राष्ट्रीय केंद्रीय परिषद सदस्यता सत्यापन पोर्टल</p>
        </div>
      </section>

      {/* Main Verification Container */}
      <section className="py-16 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col gap-8">
        
        {/* Search Box */}
        <div className="card-premium p-6 md:p-8 bg-white flex flex-col gap-5 shadow-md">
          <div className="text-left">
            <h2 className="text-lg font-black font-sora text-[#0F2B5C] uppercase tracking-tight flex items-center gap-2">
              <Search className="w-5 h-5 text-[#1A3A8F] shrink-0" />
              Enter Practitioner Credentials
            </h2>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1 pl-0.5">Verify status using Membership Number or QR Scan key</p>
          </div>

          <form action="/verify" method="GET" className="flex flex-col sm:flex-row gap-3 mt-2">
            <input
              type="text"
              name="query"
              defaultValue={searchVal}
              placeholder="e.g. 180687, 125297..."
              className="flex-1 px-4 py-3.5 text-xs bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1A3A8F] focus:bg-white text-slate-800 font-bold tracking-wider uppercase transition-all"
              required
            />
            <button
              type="submit"
              className="bg-[#1A3A8F] text-white text-xs font-black font-sora px-7 py-3.5 rounded-lg hover:bg-opacity-90 transition-all shadow-md cursor-pointer shrink-0 flex items-center justify-center gap-2"
            >
              Verify Certificate <ArrowRight className="w-4 h-4 text-[#C8992A]" />
            </button>
          </form>
        </div>

        {/* Results Box */}
        {hasSearched && (
          <div className="animate-in fade-in slide-in-from-bottom-3 duration-300">
            {practitioner ? (
              <div className={`card-premium p-6 md:p-8 border-2 flex flex-col gap-6 text-left shadow-lg ${
                practitioner.status === "APPROVED" 
                  ? "border-[#1B7F4F] bg-emerald-50/20" 
                  : practitioner.status === "REJECTED" 
                  ? "border-[#C0392B] bg-red-50/25" 
                  : "border-[#C8992A] bg-amber-50/25"
              }`}>
                
                {/* Header Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl font-black shadow-md ${
                      practitioner.status === "APPROVED" ? "bg-[#1B7F4F] text-white" : "bg-[#C8992A] text-white"
                    }`}>
                      {practitioner.status === "APPROVED" ? (
                        <CheckCircle2 className="w-6 h-6 text-white" />
                      ) : (
                        <Zap className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-base font-black font-sora text-[#0F2B5C] leading-none">
                        {practitioner.status === "APPROVED" ? "CENTRAL REGISTER VERIFIED" : "APPLICATION IN PROCESS"}
                      </h3>
                      <span className="text-[10px] text-slate-500 font-bold uppercase mt-1.5 block tracking-wider">
                        Bhartiye Physiotherapy Medical Association
                      </span>
                    </div>
                  </div>
                  
                  <span className={`text-[10px] font-black px-3 py-1.5 rounded-md border uppercase tracking-wider shadow-sm ${
                    practitioner.status === "APPROVED" 
                      ? "bg-[#1B7F4F] text-white border-[#1B7F4F]" 
                      : "bg-[#C8992A] text-white border-[#C8992A]"
                  }`}>
                    {practitioner.status}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Practitioner Full Name</span>
                    <span className="text-base font-black font-sora text-[#0F2B5C] mt-0.5">{practitioner.fullName.toUpperCase()}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Father's Name</span>
                    <span className="text-sm font-bold text-slate-800 mt-0.5">{practitioner.fatherName.toUpperCase()}</span>
                  </div>

                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Membership Number</span>
                    <span className="text-sm font-mono font-bold text-[#C8992A] mt-0.5">#{practitioner.membershipNumber || "PENDING"}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Qualification & State</span>
                    <span className="text-sm font-bold text-slate-800 mt-0.5">{practitioner.qualification} ({practitioner.state})</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Awarding University</span>
                    <span className="text-sm font-bold text-slate-800 mt-0.5">{practitioner.university} ({practitioner.yearOfPassing})</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Council Membership Date</span>
                    <span className="text-sm font-bold text-slate-800 mt-0.5">
                      {practitioner.issueDate ? new Date(practitioner.issueDate).toLocaleDateString("en-IN") : "Pending Review"}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Jurisdiction Expiry Date</span>
                    <span className="text-sm font-bold text-slate-800 mt-0.5">
                      {practitioner.expiryDate ? new Date(practitioner.expiryDate).toLocaleDateString("en-IN") : "Pending Review"}
                    </span>
                  </div>
                </div>



              </div>
            ) : (
              <div className="p-6 border border-dashed border-[#C0392B]/50 bg-red-50/20 text-left rounded-2xl flex gap-4 items-start shadow-md">
                <AlertTriangle className="w-6 h-6 text-[#C0392B] shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <h3 className="text-sm font-black font-sora text-[#C0392B] uppercase tracking-wider">Verification Failed</h3>
                  <p className="text-xs text-slate-700 font-bold leading-relaxed">{errorMsg}</p>
                </div>
              </div>
            )}
          </div>
        )}

      </section>

    </div>
  );
}
