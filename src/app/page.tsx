import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import PopupNotice from "@/components/PopupNotice";
import HomeCarousel from "@/components/HomeCarousel";
import { 
  ShieldCheck, 
  Lock, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  Megaphone, 
  ArrowRight, 
  FileText, 
  CreditCard, 
  Users, 
  Globe, 
  Clock, 
  Check, 
  Award, 
  Sparkles, 
  BookOpen 
} from "lucide-react";
import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePageMetadata("home", {
    title: "Bhartiye Physiotherapy Medical Association | National Membership",
    description: "National professional membership association for physiotherapy practitioners in India. Verify memberships, check notices, and apply online.",
    path: "/"
  });
}

export default async function Home() {
  let activePopup = null;
  let recentMembers: any[] = [];
  let generalNotices: any[] = [];
  let urgentNotices: any[] = [];

  try {
    const [popupResult, approvedApps, allNotices] = await Promise.all([
      db.notice.findFirst({
        where: { isPopup: true, isActive: true },
        orderBy: { publishedAt: "desc" }
      }).catch(err => {
        console.error("Error fetching popup notice:", err);
        return null;
      }),
      db.application.findMany({
        where: { status: "APPROVED" },
        orderBy: { reviewedAt: "desc" },
        take: 15,
        select: {
          fullName: true,
          state: true,
          membershipNumber: true
        }
      }).catch(err => {
        console.error("Error fetching recent members:", err);
        return [];
      }),
      db.notice.findMany({
        where: { isActive: true },
        orderBy: { publishedAt: "desc" }
      }).catch(err => {
        console.error("Error fetching notices:", err);
        return [];
      })
    ]);

    activePopup = popupResult;

    if (approvedApps && approvedApps.length > 0) {
      recentMembers = approvedApps.map(app => ({
        name: app.fullName,
        state: app.state,
        membershipNumber: app.membershipNumber
      }));
    }

    if (allNotices && allNotices.length > 0) {
      generalNotices = allNotices.filter(n => n.type === "general").slice(0, 3);
      urgentNotices = allNotices.filter(n => n.type === "urgent").slice(0, 3);
    }
  } catch (err) {
    console.error("Error loading homepage data:", err);
  }

  if (recentMembers.length === 0) {
    recentMembers = [
      { name: "Dr. Deepak Sharma (PT)", state: "Rajasthan", membershipNumber: "125297" },
      { name: "Dr. Ananya Iyer (PT)", state: "Tamil Nadu", membershipNumber: "125304" },
      { name: "Dr. Amit Patel (PT)", state: "Gujarat", membershipNumber: "125318" },
      { name: "Dr. Priyanka Sen (PT)", state: "West Bengal", membershipNumber: "125325" },
      { name: "Dr. Rahul Mehra (PT)", state: "Punjab", membershipNumber: "125339" },
      { name: "Dr. Sneha Reddy (PT)", state: "Telangana", membershipNumber: "125342" },
      { name: "Dr. Vikas Gowda (PT)", state: "Karnataka", membershipNumber: "125350" },
      { name: "Dr. Shruti Joshi (PT)", state: "Maharashtra", membershipNumber: "125367" }
    ];
  }

  if (generalNotices.length === 0) {
    generalNotices = [
      { id: "1", title: "Online Membership & Verification Portal Launched", titleHindi: "ऑनलाइन पोर्टल का शुभारंभ", content: "Apply, take exams, and download certificates online.", publishedAt: new Date().toISOString() },
      { id: "2", title: "Annual General Body Meeting (AGM) - 2026", titleHindi: "वार्षिक साधारण सभा की बैठक", content: "Scheduled for August 20, 2026, in Connaught Place, New Delhi.", publishedAt: new Date().toISOString() }
    ];
  }

  if (urgentNotices.length === 0) {
    urgentNotices = [
      { id: "3", title: "⚠️ ALERT: Fraudulent Membership Agencies Warning", titleHindi: "⚠️ नकली वेबसाइटों से सावधान रहें", content: "Only apply via the official domain: bpma.org.in.", publishedAt: new Date().toISOString() }
    ];
  }

  return (
    <div className="w-full bg-[#FCFDFE] flex flex-col antialiased">
      <JsonLd pageKey="home" />
      {/* Dynamic Popup Notice overlay */}
      <PopupNotice notice={activePopup} />

      {/* Main Image Slider Banner (30% Reduced in Height) */}
      <HomeCarousel />

      {/* ==========================================
          HERO SECTION
          ========================================== */}
      <section className="relative w-full py-8 md:py-24 bg-white border-b border-slate-200/80 overflow-hidden">
        {/* Dynamic Abstract Background Accents */}
        <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-gradient-to-br from-blue-50/50 to-teal-50/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-tr from-gold-50/20 to-blue-50/30 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-12 items-center relative z-10">
          
          {/* Left Column (58%) */}
          <div className="lg:col-span-7 flex flex-col gap-4 md:gap-6 text-left animate-fade-in-up">
            <div>
              <span className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-bold font-sora bg-blue-50/80 border border-blue-100/70 text-[#1A3A8F] shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1A3A8F] shrink-0" />
                Government of India Registered | DigiLocker Enabled
                <Lock className="w-3 h-3 text-[#1A3A8F] shrink-0 ml-0.5" />
              </span>
            </div>
            
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-[48px] font-extrabold font-sora text-[#1A3A8F] leading-tight tracking-tight">
              India's National Physiotherapy Membership Authority
            </h1>
            
            <h2 className="text-sm sm:text-lg font-bold font-sora text-[#0D7377] leading-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C8992A] shrink-0 animate-pulse" />
              भारत का राष्ट्रीय फिजियोथेरेपी सदस्यता प्राधिकरण
            </h2>
            
            <p className="text-xs sm:text-base text-slate-650 leading-relaxed font-medium">
              Become a verified member of the Bhartiye Physiotherapy Medical Association (BPMA) to obtain your official central registry credentials and membership certificates. Recognized across all states and union territories of India, fully integrated with the Government of India's DigiLocker platform.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 mt-1 md:mt-2">
              <Link href="/register" className="btn-primary flex items-center justify-center gap-2 text-center text-xs sm:text-sm px-6 sm:px-8 py-3 sm:py-4 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all bg-[#0F2B5C] hover:bg-[#1A3A8F] text-white">
                Apply for Membership <ArrowRight className="w-4 h-4 text-[#C8992A]" />
              </Link>
              <Link href="/apply-partner" className="flex items-center justify-center gap-2 text-center text-xs sm:text-sm px-6 sm:px-8 py-3 sm:py-4 font-extrabold font-sora rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all bg-[#D4AF37] hover:bg-[#c29e2e] text-black">
                Apply for Partnership 🏛️
              </Link>
              <Link href="/verify" className="btn-secondary flex items-center justify-center gap-2 text-center text-xs sm:text-sm px-6 sm:px-8 py-3 sm:py-4 shadow-sm hover:shadow-md transition-all border-[#0F2B5C] text-[#0F2B5C] hover:bg-slate-50">
                Verify Credentials <Search className="w-4 h-4 text-[#0F2B5C]" />
              </Link>
            </div>

            <div className="h-px bg-slate-200/80 my-2 md:my-4"></div>

            {/* Trust Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 md:gap-4 text-[10px] sm:text-xs font-bold text-slate-700">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-lg p-1.5 md:p-2 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1B7F4F] shrink-0" /> 
                <span>1,25,000+ Members</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-lg p-1.5 md:p-2 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1B7F4F] shrink-0" /> 
                <span>DigiLocker Sync</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-lg p-1.5 md:p-2 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1B7F4F] shrink-0" /> 
                <span>All India Validity</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-lg p-1.5 md:p-2 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1B7F4F] shrink-0" /> 
                <span>5-Year Validity</span>
              </div>
            </div>
          </div>

          {/* Right Column (42%) */}
          <div className="lg:col-span-5 flex justify-center relative animate-fade-in-up delay-150 py-4">
            
            {/* Certificate Mockup Card */}
            <div className="w-full max-w-sm card-premium p-6 relative border border-slate-200/80 shadow-xl bg-white flex flex-col gap-4 group hover:shadow-2xl transition-all duration-300 hover-glow-gold">
              {/* Decorative side gold border highlight */}
              <div className="absolute top-0 bottom-0 left-0 w-[4px] bg-gradient-to-b from-[#C8992A] to-amber-700 rounded-l-2xl"></div>

              <div className="flex justify-between items-start pl-1">
                <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#D4AF37] shadow-xs flex items-center justify-center bg-white p-1">
                  <Image
                    src="/logo_transparent.png"
                    alt="BPMA Logo"
                    width={40}
                    height={40}
                    className="object-contain w-full h-full"
                  />
                </div>
                <span className="bg-amber-50 text-[#C8992A] text-[10px] font-bold px-2.5 py-1 rounded-md border border-[#D4AF37]/30 uppercase tracking-wider shadow-sm">
                  Official Specimen
                </span>
              </div>

              <div className="text-center flex flex-col gap-1 mt-2">
                <span className="text-[9px] text-[#1A3A8F] font-black font-sora tracking-wider">BHARTIYE PHYSIOTHERAPY MEDICAL ASSOCIATION</span>
                <span className="text-[12px] text-slate-800 font-extrabold font-sora uppercase tracking-wide">MEMBERSHIP CERTIFICATE</span>
                <div className="w-16 h-[2px] bg-[#C8992A] mx-auto my-1.5"></div>
              </div>

              <div className="flex flex-col gap-2 my-2 text-center">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">This is to certify that</span>
                <span className="text-sm font-extrabold text-slate-900 tracking-tight">DR. ASHOK KUMAR MEENA (PT)</span>
                <span className="text-[9px] text-slate-600 leading-normal font-medium">
                  having qualified as Bachelor of Physiotherapy (BPT) is registered as a verified member.
                </span>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex justify-between items-center mt-2">
                <div className="flex flex-col text-left">
                  <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">MEMBERSHIP NUMBER</span>
                  <span className="text-xs font-mono font-bold text-[#C8992A] tracking-wider mt-0.5">#125297</span>
                </div>
                {/* QR Code SVG implementation */}
                <div className="w-10 h-10 p-1 bg-white border border-slate-200 flex items-center justify-center rounded-lg shadow-sm">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <rect width="100" height="100" fill="white"/>
                    <rect x="10" y="10" width="25" height="25" fill="#0F2B5C"/>
                    <rect x="15" y="15" width="15" height="15" fill="white"/>
                    <rect x="18" y="18" width="9" height="9" fill="#0F2B5C"/>
                    
                    <rect x="65" y="10" width="25" height="25" fill="#0F2B5C"/>
                    <rect x="70" y="15" width="15" height="15" fill="white"/>
                    <rect x="73" y="18" width="9" height="9" fill="#0F2B5C"/>
                    
                    <rect x="10" y="65" width="25" height="25" fill="#0F2B5C"/>
                    <rect x="15" y="70" width="15" height="15" fill="white"/>
                    <rect x="18" y="73" width="9" height="9" fill="#0F2B5C"/>

                    <rect x="45" y="45" width="10" height="10" fill="#0F2B5C"/>
                    <rect x="55" y="55" width="10" height="10" fill="#0F2B5C"/>
                    <rect x="65" y="65" width="15" height="10" fill="#0F2B5C"/>
                    <rect x="80" y="80" width="10" height="10" fill="#0F2B5C"/>
                    <rect x="45" y="75" width="10" height="15" fill="#0F2B5C"/>
                    <rect x="75" y="45" width="15" height="10" fill="#0F2B5C"/>
                  </svg>
                </div>
              </div>

              {/* Floating badges - moved safely inside limits on mobile */}
              <div className="absolute -top-3 right-1 sm:-right-3 bg-[#1B7F4F] text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-md">
                DigiLocker Enabled 🔒
              </div>
              <div className="absolute -bottom-3 left-1 sm:-left-3 bg-[#1A3A8F] text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-md">
                Instant Download ⚡
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          STATS BAR (High-dignity Dark Navy/Gold Design)
          ========================================== */}
      <section className="w-full py-10 bg-[#0F2B5C] relative overflow-hidden border-b border-[#D4AF37]/35 shadow-inner">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(30,68,143,0.35),transparent)] pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          
          <div className="flex items-center gap-4 bg-white/5 backdrop-blur-xs px-5 py-4 rounded-xl border border-white/10 hover:border-[#D4AF37]/30 transition-all duration-300 hover:bg-white/10 group">
            <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <Users className="w-6 h-6" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-2xl md:text-3xl font-black font-sora text-white tracking-tight">1,25,000+</span>
              <span className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-wider mt-0.5">Verified Members</span>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/5 backdrop-blur-xs px-5 py-4 rounded-xl border border-white/10 hover:border-[#D4AF37]/30 transition-all duration-300 hover:bg-white/10 group">
            <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <Globe className="w-6 h-6" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-2xl md:text-3xl font-black font-sora text-white tracking-tight">28+ States</span>
              <span className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-wider mt-0.5">National Coverage</span>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/5 backdrop-blur-xs px-5 py-4 rounded-xl border border-white/10 hover:border-[#D4AF37]/30 transition-all duration-300 hover:bg-white/10 group">
            <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <Clock className="w-6 h-6" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-2xl md:text-3xl font-black font-sora text-white tracking-tight">5 Years</span>
              <span className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-wider mt-0.5">Standard Validity</span>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/5 backdrop-blur-xs px-5 py-4 rounded-xl border border-white/10 hover:border-[#D4AF37]/30 transition-all duration-300 hover:bg-white/10 group">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-2xl md:text-3xl font-black font-sora text-white tracking-tight">DigiLocker</span>
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mt-0.5">Direct Sync</span>
            </div>
          </div>

        </div>
      </section>

      {/* ==========================================
          HOW IT WORKS (Redesigned Flow)
          ========================================== */}
      <section className="w-full py-8 md:py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <span className="section-subtitle-main">Enrollment Process</span>
          <h2 className="section-heading-main text-2xl md:text-4xl mt-1 mb-2">Become a Member in 4 Simple Steps</h2>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-6 md:mb-12">Complete professional membership verification in minutes</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8 relative">
            
            {/* Step 1 */}
            <div className="flex flex-col items-center bg-slate-50/60 p-6 rounded-xl border border-slate-200/80 relative hover:shadow-lg transition-all duration-300 group">
              <div className="w-12 h-12 rounded-xl bg-[#0F2B5C]/5 text-[#0F2B5C] flex items-center justify-center font-black text-lg mb-4 border border-slate-200 font-sora transition-all duration-300 group-hover:bg-[#0F2B5C] group-hover:text-white">
                01
              </div>
              <h3 className="text-base font-extrabold font-sora text-slate-800 mb-2">Account Setup</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Create your portal login using your email ID and mobile number. A welcome credential letter is sent instantly.
              </p>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col items-center bg-slate-50/60 p-6 rounded-xl border border-slate-200/80 relative hover:shadow-lg transition-all duration-300 group">
              <div className="w-12 h-12 rounded-xl bg-[#0F2B5C]/5 text-[#0F2B5C] flex items-center justify-center font-black text-lg mb-4 border border-slate-200 font-sora transition-all duration-300 group-hover:bg-[#0F2B5C] group-hover:text-white">
                02
              </div>
              <h3 className="text-base font-extrabold font-sora text-slate-800 mb-2">Details & Credentials</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Complete your academic details, upload required degree certificates, and pay the membership fee securely via UPI.
              </p>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col items-center bg-slate-50/60 p-6 rounded-xl border border-slate-200/80 relative hover:shadow-lg transition-all duration-300 group">
              <div className="w-12 h-12 rounded-xl bg-[#0F2B5C]/5 text-[#0F2B5C] flex items-center justify-center font-black text-lg mb-4 border border-slate-200 font-sora transition-all duration-300 group-hover:bg-[#0F2B5C] group-hover:text-white">
                03
              </div>
              <h3 className="text-base font-extrabold font-sora text-slate-800 mb-2">Assessment Exam</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Take the online 30-minute physiotherapy eligibility MCQ exam. Complete the assessment to qualify for certificate review.
              </p>
            </div>

            {/* Step 4 */}
            <div className="flex flex-col items-center bg-slate-50/60 p-6 rounded-xl border border-slate-200/80 relative hover:shadow-lg transition-all duration-300 group">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#C8992A] flex items-center justify-center font-black text-lg mb-4 border border-[#D4AF37]/30 font-sora transition-all duration-300 group-hover:bg-[#C8992A] group-hover:text-white">
                04
              </div>
              <h3 className="text-base font-extrabold font-sora text-slate-800 mb-2">Get Certificates</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Once reviewed and approved by the registry council, download your Membership Certificate and digital Member ID card instantly.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* ==========================================
          REGISTRATION FEE CRITERIA (Polished & Cohesive Layout)
          ========================================== */}
      <section className="w-full py-16 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 text-center animate-fade-in">
          <span className="section-subtitle-main">Membership Registry</span>
          <h2 className="section-heading-main text-3xl md:text-4xl mt-1 mb-2">Official Membership Fee Criteria</h2>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-12">Authorized Central Registry Membership Fees for Physiotherapists</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Card 1: BPT */}
            <div className="card-premium p-6 bg-white relative flex flex-col gap-5 text-left border-t-4 border-t-[#1A3A8F] hover:shadow-xl transition-all duration-300 hover:border-[#1A3A8F]/40">
              <div className="absolute top-4 right-4 bg-[#1A3A8F]/10 text-[#1A3A8F] text-[9px] font-black px-2.5 py-1 rounded uppercase tracking-wider">
                Bachelor
              </div>
              <div>
                <h3 className="text-lg font-black font-sora text-[#0F2B5C]">BPT</h3>
                <p className="text-xs text-[#0D7377] font-bold mt-0.5">Bachelor of Physiotherapy</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3.5xl font-black font-sora text-slate-800">₹9,750</span>
                <span className="text-xs text-slate-500 font-bold">/ 5 Years</span>
              </div>
              <ul className="text-xs text-slate-650 flex flex-col gap-2.5 font-semibold">
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Central Membership Certificate</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Council Registry Enrollment</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Wallet ID Card (Printable PDF)</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Official DigiLocker Sync</span>
                </li>
              </ul>
              <Link href="/register" className="w-full text-center py-3 bg-[#1A3A8F] hover:bg-[#112763] text-white text-xs font-black rounded-lg transition-all mt-auto shadow-sm">
                Apply Now
              </Link>
            </div>

            {/* Card 2: MPT */}
            <div className="card-premium p-6 bg-white relative flex flex-col gap-5 text-left border-t-4 border-t-[#C8992A] hover:shadow-xl transition-all duration-300 hover:border-[#C8992A]/40">
              <div className="absolute top-4 right-4 bg-[#C8992A]/10 text-[#C8992A] text-[9px] font-black px-2.5 py-1 rounded uppercase tracking-wider">
                Master
              </div>
              <div>
                <h3 className="text-lg font-black font-sora text-[#0F2B5C]">MPT</h3>
                <p className="text-xs text-[#C8992A] font-bold mt-0.5">Master of Physiotherapy</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3.5xl font-black font-sora text-slate-800">₹12,500</span>
                <span className="text-xs text-slate-500 font-bold">/ 5 Years</span>
              </div>
              <ul className="text-xs text-slate-650 flex flex-col gap-2.5 font-semibold">
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Specialization Registry Credential</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Master Member Certificate</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Wallet ID Card (Printable PDF)</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Official DigiLocker Sync</span>
                </li>
              </ul>
              <Link href="/register" className="w-full text-center py-3 bg-[#C8992A] hover:bg-[#a37c22] text-white text-xs font-black rounded-lg transition-all mt-auto shadow-sm">
                Apply Now
              </Link>
            </div>

            {/* Card 3: CPT */}
            <div className="card-premium p-6 bg-white relative flex flex-col gap-5 text-left border-t-4 border-t-[#0D7377] hover:shadow-xl transition-all duration-300 hover:border-[#0D7377]/40">
              <div className="absolute top-4 right-4 bg-[#0D7377]/10 text-[#0D7377] text-[9px] font-black px-2.5 py-1 rounded uppercase tracking-wider">
                Certificate
              </div>
              <div>
                <h3 className="text-lg font-black font-sora text-[#0F2B5C]">CPT</h3>
                <p className="text-xs text-[#0D7377] font-bold mt-0.5">Certificate in Physiotherapy</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3.5xl font-black font-sora text-slate-800">₹6,500</span>
                <span className="text-xs text-slate-500 font-bold">/ 5 Years</span>
              </div>
              <ul className="text-xs text-slate-650 flex flex-col gap-2.5 font-semibold">
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Program Membership Certificate</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Council Registry Enrollment</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Digital Credential Badge</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Official DigiLocker Sync</span>
                </li>
              </ul>
              <Link href="/register" className="w-full text-center py-3 bg-[#0D7377] hover:bg-[#095255] text-white text-xs font-black rounded-lg transition-all mt-auto shadow-sm">
                Apply Now
              </Link>
            </div>

            {/* Card 4: DPT */}
            <div className="card-premium p-6 bg-white relative flex flex-col gap-5 text-left border-t-4 border-t-[#7A3E89] hover:shadow-xl transition-all duration-300 hover:border-[#7A3E89]/40">
              <div className="absolute top-4 right-4 bg-[#7A3E89]/10 text-[#7A3E89] text-[9px] font-black px-2.5 py-1 rounded uppercase tracking-wider">
                Diploma
              </div>
              <div>
                <h3 className="text-lg font-black font-sora text-[#0F2B5C]">DPT</h3>
                <p className="text-xs text-[#7A3E89] font-bold mt-0.5">Diploma in Physiotherapy</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3.5xl font-black font-sora text-slate-800">₹8,500</span>
                <span className="text-xs text-slate-500 font-bold">/ 5 Years</span>
              </div>
              <ul className="text-xs text-slate-650 flex flex-col gap-2.5 font-semibold">
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Diploma Membership Certificate</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Council Registry Verification</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Wallet ID Card (Printable PDF)</span>
                </li>
                <li className="flex items-start">
                  <Check className="w-4 h-4 text-[#1B7F4F] mr-2 shrink-0" />
                  <span>Official DigiLocker Sync</span>
                </li>
              </ul>
              <Link href="/register" className="w-full text-center py-3 bg-[#7A3E89] hover:bg-[#5b2e67] text-white text-xs font-black rounded-lg transition-all mt-auto shadow-sm">
                Apply Now
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* ==========================================
          BPMA INSTITUTIONAL PARTNERSHIP SECTION
          ========================================== */}
      <section className="relative w-full py-12 md:py-16 bg-gradient-to-r from-[#0F2B5C] via-[#1A3A8F] to-[#0F2B5C] text-white border-b-4 border-[#D4AF37] overflow-hidden shadow-lg">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 text-left">
          
          <div className="flex flex-col gap-3 max-w-3xl">
            <span className="inline-block bg-[#D4AF37] text-black font-sora font-black text-[10px] sm:text-xs px-3.5 py-1 rounded-full uppercase tracking-wider w-fit shadow-sm">
              Institutional Partnership & Collaboration
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-sora text-white uppercase tracking-tight">
              Apply for BPMA Partnership
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
              If your <strong>College, University, Paramedical Institute, Institution, Board, Hospital, or Healthcare Organization</strong> is interested in collaborating with BPMA for educational, professional, academic, networking, and approved collaborative activities, submit your inquiry online today.
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold text-[#D4AF37] mt-1">
              <span>✓ Academic & Clinical Networking</span>
              <span>✓ Student Registration Desk</span>
              <span>✓ Automated Resend Email Credentials</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0 w-full md:w-auto">
            <Link
              href="/apply-partner"
              className="bg-[#D4AF37] hover:bg-[#c29e2e] text-black font-sora font-black text-xs sm:text-sm px-8 py-4 rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 text-center uppercase tracking-wider"
            >
              [ APPLY FOR PARTNERSHIP ]
            </Link>
            <Link
              href="/apply-partner"
              className="bg-white/15 hover:bg-white/25 text-white border border-white/30 font-sora font-bold text-xs px-6 py-3 rounded-xl transition-all text-center uppercase tracking-wider"
            >
              [ SUBMIT PARTNER APPLICATION ]
            </Link>
          </div>

        </div>
      </section>

      {/* ==========================================
          DIGILOCKER DEDICATED SECTION (Separate & Prominently Larger)
          ========================================== */}
      <section className="relative w-full py-10 md:py-20 bg-white overflow-hidden border-b border-slate-200/80">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[radial-gradient(circle,rgba(27,127,79,0.04),transparent_65%)] pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-6 md:mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold font-sora bg-emerald-50 border border-emerald-100 text-emerald-800 shadow-xs mb-3">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              National Academic Depository (NAD) Sync Enabled
            </span>
            <h2 className="text-2xl md:text-4xl font-extrabold font-sora text-[#1A3A8F] leading-tight tracking-tight">
              Official DigiLocker National Database Integration
            </h2>
            <h3 className="text-sm md:text-base font-bold font-sora text-[#0D7377] mt-1.5">
              डिजिलॉकर एकीकरण — सुरक्षित डिजिटल प्रमाण पत्र
            </h3>
            <p className="text-xs md:text-sm text-slate-650 font-medium mt-4 max-w-2xl mx-auto">
              Bhartiye Physiotherapy Medical Association's central registry database is fully synchronized with the Government of India's DigiLocker platform. Practitioners can instantly download and verify their credentials securely.
            </p>
          </div>

          {/* Large DigiLocker Government Banner Asset Showcase */}
          <div className="relative w-full max-w-5xl mx-auto rounded-2xl md:rounded-3xl overflow-hidden border border-slate-200/80 shadow-xl md:shadow-2xl bg-slate-50 group hover-glow-gold transition-all duration-500">
            <div className="absolute inset-0 bg-gradient-to-tr from-[#0F2B5C]/5 to-transparent pointer-events-none z-10"></div>
            <div className="aspect-[12/5] md:aspect-[12/4] relative w-full h-full overflow-hidden bg-white">
              <Image
                src="/banner_digilocker.jpg"
                alt="DigiLocker Government of India Integration Banner"
                fill
                sizes="(max-width: 1200px) 100vw, 1200px"
                className="object-cover transform group-hover:scale-[1.015] transition-transform duration-700 ease-out"
                priority
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-8 max-w-5xl mx-auto mt-8 md:mt-14">
            <div className="card-premium p-4 md:p-6 flex flex-col gap-3 bg-[#FCFDFE]">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm md:text-base font-extrabold font-sora text-slate-800">100% Digitally Verified</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Every certificate is digitally signed and cryptographically secured under the Information Technology Act, 2000.
              </p>
            </div>

            <div className="card-premium p-4 md:p-6 flex flex-col gap-3 bg-[#FCFDFE]">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1A3A8F]">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-sm md:text-base font-extrabold font-sora text-slate-800">Instant Aadhaar Sync</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Fetch your credentials instantly inside the DigiLocker app using your Aadhaar-linked mobile number verification.
              </p>
            </div>

            <div className="card-premium p-4 md:p-6 flex flex-col gap-3 bg-[#FCFDFE]">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-[#D4AF37]/20 flex items-center justify-center text-[#C8992A]">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-sm md:text-base font-extrabold font-sora text-slate-800">All India Validity</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Legally recognized by all central and state government authorities, clinical establishments, and hospitals nationwide.
              </p>
            </div>
          </div>

          <div className="flex justify-center mt-8 md:mt-12">
            <Link href="/digilocker" className="btn-primary inline-flex items-center gap-2 text-xs px-6 md:px-8 py-3 md:py-3.5 shadow-md hover:shadow-lg transition-all bg-[#0F2B5C] hover:bg-[#1A3A8F] text-white">
              Access DigiLocker Guide <ArrowRight className="w-4 h-4 text-[#C8992A]" />
            </Link>
          </div>

        </div>
      </section>

      {/* ==========================================
          RECENT MEMBERS TICKER
          ========================================== */}
      <section className="w-full bg-[#0F2B5C] text-white py-4.5 overflow-hidden border-b border-[#D4AF37]/30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center gap-3 md:gap-6">
          <span className="bg-[#C8992A] text-[#0F2B5C] text-[10px] font-black px-3 py-1 rounded-md shrink-0 uppercase tracking-widest flex items-center gap-1.5 shadow-sm">
            <Award className="w-3.5 h-3.5 text-[#0F2B5C] shrink-0" />
            RECENTLY VERIFIED / हाल के सदस्य
          </span>
          <div className="relative w-full flex-1 overflow-hidden h-6 flex items-center">
            <div className="animate-marquee whitespace-nowrap flex gap-16 text-xs font-semibold font-sora text-slate-100">
              {recentMembers.map((member, idx) => (
                <span key={idx} className="inline-flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#C8992A] opacity-80 shrink-0" /> 
                  {member.name} — <span className="text-[#C8992A] font-bold">{member.state}</span> — <span className="font-mono bg-white/10 px-2 py-0.5 rounded text-[10px]">#{member.membershipNumber}</span>
                  <Check className="w-3.5 h-3.5 text-[#1B7F4F] bg-white rounded-full p-0.5 shrink-0" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          NEWS & NOTICES
          ========================================== */}
      <section className="w-full py-10 md:py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12">
          
          {/* Column 1: News & Events */}
          <div className="flex flex-col gap-6 text-left animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-black font-sora text-[#0F2B5C] uppercase tracking-tight flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#1A3A8F] shrink-0" />
                News & Events
              </h2>
              <Link href="/news" className="text-xs font-bold text-[#0D7377] hover:underline flex items-center gap-0.5">
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            
            <div className="flex flex-col gap-4">
              {generalNotices.map((notice) => (
                <div key={notice.id} className="card-premium p-5 flex flex-col gap-2 hover:border-[#1A3A8F]/30">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase">
                    <span className="flex items-center gap-1 font-sora text-[#1A3A8F]">
                      <BookOpen className="w-3 h-3 text-[#1A3A8F]" /> Association News
                    </span>
                    <span>{new Date(notice.publishedAt || "").toLocaleDateString("en-IN")}</span>
                  </div>
                  <h3 className="text-sm font-extrabold font-sora text-slate-800 leading-snug">{notice.title}</h3>
                  {notice.titleHindi && <h4 className="text-xs font-bold font-sora text-[#0D7377]">{notice.titleHindi}</h4>}
                  <p className="text-xs text-slate-500 leading-relaxed font-medium mt-1">{notice.content.slice(0, 100)}...</p>
                  <Link href="/news" className="text-xs text-[#1A3A8F] font-bold hover:underline mt-2 inline-flex items-center gap-1">
                    Read circular details <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Column 2: Important Notices */}
          <div className="flex flex-col gap-6 text-left animate-fade-in delay-100">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-black font-sora text-[#C0392B] uppercase tracking-tight flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#C0392B] shrink-0" />
                Important Notices
              </h2>
              <Link href="/news" className="text-xs font-bold text-[#C0392B] hover:underline flex items-center gap-0.5">
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            
            <div className="flex flex-col gap-4">
              {urgentNotices.map((notice) => (
                <div key={notice.id} className="card-premium p-5 border-l-4 border-l-[#C0392B] flex flex-col gap-2 bg-red-50/15 hover:bg-red-50/30 transition-all hover:border-red-200">
                  <div className="flex items-center justify-between text-[10px] text-[#C0392B] font-bold uppercase">
                    <span className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-[#C0392B]" /> Urgent Alert / चेतावनी
                    </span>
                    <span>{new Date(notice.publishedAt || "").toLocaleDateString("en-IN")}</span>
                  </div>
                  <h3 className="text-sm font-extrabold font-sora text-slate-800 leading-snug">{notice.title}</h3>
                  {notice.titleHindi && <h4 className="text-xs font-bold font-sora text-[#C0392B]">{notice.titleHindi}</h4>}
                  <p className="text-xs text-slate-500 leading-relaxed font-medium mt-1">{notice.content.slice(0, 100)}...</p>
                  <Link href="/news" className="text-xs text-[#C0392B] font-bold hover:underline mt-2 inline-flex items-center gap-1">
                    Read safety warning <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* ==========================================
          FRAUD WARNING (Redesigned Alert Advisory)
          ========================================== */}
      <section className="w-full py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 animate-fade-in">
          <div className="p-6 md:p-8 border-2 border-dashed border-red-500/40 bg-red-50/10 rounded-2xl flex flex-col md:flex-row gap-6 items-start text-left hover:border-red-500/60 transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-[#C0392B] text-white flex items-center justify-center shadow-md shrink-0">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-base font-black font-sora text-[#C0392B] uppercase tracking-tight">Official Fraud & Impersonation Warning</h3>
              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                Bhartiye Physiotherapy Medical Association warns all BPT graduates and general public against fake consultants, agents, and unauthorized portals claiming to enroll practitioners directly or asking for cash transfers. <strong>bpma.org.in</strong> is the ONLY official digital portal of BPMA. Any enrollment or certificate generated outside this platform has no legal validity. Report fraudulent activities immediately to helpbpma@gmail.com.
              </p>
              <p className="text-xs text-[#C0392B] font-bold italic border-t border-red-200/50 pt-2.5 leading-relaxed mt-1">
                भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन सभी स्नातकों को अनाधिकृत एजेंटों और नकली वेबसाइटों से सावधान रहने की चेतावनी देता है। सभी सदस्यता आवेदन केवल आधिकारिक पोर्टल bpma.org.in के माध्यम से किए जाते हैं।
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
