import Link from "next/link";
import { 
  ShieldCheck, 
  Award, 
  BookOpen, 
  FileText, 
  User, 
  Shield, 
  Scale, 
  Lock, 
  CheckCircle2, 
  ArrowRight,
  Eye,
  Compass,
  Heart,
  Building2,
  AlertTriangle,
  Sparkles,
  Users
} from "lucide-react";
import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export async function generateMetadata() {
  return generatePageMetadata("about", {
    title: "About Us | Bhartiye Physiotherapy Medical Association",
    description: "Learn about the history, governing board, objectives, membership guidelines, and notary requirements of the Bhartiye Physiotherapy Medical Association.",
    path: "/about"
  });
}

export default function AboutPage() {
  const boardMembers = [
    { name: "Dr. R. K. Sharma (PT)", role: "President", qualification: "Ph.D., MPT (Orthopedics)", experience: "25+ Years Experience" },
    { name: "Dr. Sandeep Kumar (PT)", role: "Secretary General", qualification: "MPT (Neurology), BPT", experience: "20+ Years Experience" },
    { name: "Dr. Meenakshi Rao (PT)", role: "Treasurer", qualification: "MPT (Cardiopulmonary)", experience: "18+ Years Experience" },
    { name: "Dr. Rajesh G. Patel (PT)", role: "Registrar, Verification Board", qualification: "MPT (Sports Medicine)", experience: "15+ Years Experience" },
  ];

  const coreValues = [
    { title: "Professional Excellence", desc: "Upholding the highest standards in clinical skills and patient services." },
    { title: "Integrity & Transparency", desc: "Operating with clear practices, open communication, and honest governance." },
    { title: "Ethics & Accountability", desc: "Adhering to professional codes of conduct and clinical accountability." },
    { title: "Continuous Learning", desc: "Fostering constant growth through training, workshops, and academics." },
    { title: "Patient-Centred Care", desc: "Prioritizing the health, recovery, and dignity of every patient." },
    { title: "Innovation & Research", desc: "Encouraging scientific inquiry, clinical research, and evidence-based work." },
    { title: "Professional Collaboration", desc: "Building networks with healthcare professionals and institutions." },
    { title: "Social Responsibility", desc: "Contributing to public health, community rehabilitation, and wellness awareness." }
  ];

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      <JsonLd pageKey="about" />
      
      {/* Page Header */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold font-sora bg-white/10 text-amber-300 border border-white/10 w-fit mx-auto shadow-sm animate-fade-in">
            <Shield className="w-3.5 h-3.5 text-amber-300" />
            National Association Overview
          </span>
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">About BPMA India</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase">भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन — राष्ट्रीय व्यावसायिक सदस्यता संगठन</p>
        </div>
      </section>

      {/* Main Info Section */}
      <section className="py-16 md:py-24 bg-white relative">
        <div className="max-w-5xl mx-auto px-4 flex flex-col gap-12 text-left">
          
          {/* Corporate Profile Header */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 flex flex-col gap-6">
              <h2 className="text-2xl md:text-3xl font-black font-sora text-[#0F2B5C] tracking-tight leading-tight">
                Empowering Physiotherapy Professionals Through Knowledge, Ethics & Professional Development
              </h2>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed font-semibold">
                <strong>Bhartiye Physiotherapy Medical Association (BPMA)</strong> is a <strong>Section 8 Non-Profit Organization</strong> registered under the <strong>Companies Act, 2013, Government of India</strong>, dedicated to promoting excellence, ethical practice, professional development, and awareness in the field of physiotherapy.
              </p>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed font-medium">
                BPMA serves as a professional membership organization that brings together physiotherapists, students, educators, researchers, rehabilitation professionals, and healthcare institutions on a common platform to encourage continuous learning, professional networking, and evidence-based practice.
              </p>
            </div>
            
            {/* Registration Box Card */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 flex flex-col gap-4 shadow-sm">
              <div className="w-12 h-12 bg-[#0F2B5C]/10 rounded-xl flex items-center justify-center text-[#0F2B5C] mb-2">
                <Building2 className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-extrabold font-sora text-[#0F2B5C] uppercase tracking-wide">Legal Registration</h4>
              <p className="text-xs text-slate-500 font-bold leading-relaxed">
                Incorporated as a Section 8 Non-Profit Company under the Companies Act, 2013 (Ministry of Corporate Affairs, Govt of India).
              </p>
              <div className="h-px bg-slate-200 my-2" />
              <div className="text-[10px] text-emerald-700 bg-emerald-50 font-black border border-emerald-100 rounded-lg px-3 py-2 text-center uppercase tracking-wider">
                ✓ Govt Registered Entity
              </div>
            </div>
          </div>

          {/* Detailed Paragraphs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm text-slate-600 leading-relaxed font-medium">
            <p>
              Our objective is to strengthen the physiotherapy profession by supporting education, skill development, research, ethical standards, professional awareness, and rehabilitation services while encouraging compliance with applicable laws and regulatory requirements.
            </p>
            <p>
              BPMA organizes educational programs, workshops, webinars, conferences, awareness campaigns, and professional development initiatives to help members enhance their clinical knowledge and professional competencies.
            </p>
            <p className="md:col-span-2 bg-[#0F2B5C]/5 border-l-4 border-[#0F2B5C] p-4 md:p-5 rounded-r-xl font-semibold text-[#0F2B5C]">
              We also provide guidance relating to professional documentation, ethical practice, clinic management, digital membership services, and continuing professional education. Our aim is to help members remain informed about developments in physiotherapy, rehabilitation, and allied healthcare.
            </p>
          </div>

          {/* Vision & Mission */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
            {/* Vision Card */}
            <div className="bg-[#0F2B5C] text-white rounded-2xl p-6 md:p-8 flex flex-col gap-4 shadow-md relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 opacity-10">
                <Eye className="w-40 h-40" />
              </div>
              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-amber-300">
                <Eye className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-black font-sora uppercase tracking-wider text-amber-300">Our Vision</h3>
              <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-bold italic">
                "To promote ethical, evidence-based, patient-centred physiotherapy practice and contribute to the advancement of rehabilitation services across India through education, professional development, research, and collaboration."
              </p>
            </div>

            {/* Mission Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 md:p-8 flex flex-col gap-4 shadow-sm">
              <div className="w-10 h-10 bg-[#0F2B5C]/10 rounded-xl flex items-center justify-center text-[#0F2B5C]">
                <Compass className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-black font-sora uppercase tracking-wider text-[#0F2B5C]">Our Mission</h3>
              <ul className="text-xs md:text-sm text-slate-600 space-y-2.5 font-semibold">
                <li className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Promote ethical and evidence-based physiotherapy practice.</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Support continuing professional education and skill development.</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Encourage research, innovation, and academic excellence.</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Create a strong professional network for physiotherapy professionals.</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Promote public awareness about rehabilitation and physiotherapy services.</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Encourage compliance with applicable healthcare laws, professional ethics, and regulatory standards.</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Support members through educational resources, professional guidance, and networking opportunities.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Core Values */}
          <div className="flex flex-col gap-6 mt-4">
            <div className="text-center md:text-left">
              <h3 className="text-xl md:text-2xl font-black font-sora text-[#0F2B5C] uppercase tracking-tight">Our Core Values</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-1">The foundational pillars that guide our organization</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {coreValues.map((value, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200/80 hover:border-blue-200 transition-all rounded-xl p-5 flex flex-col gap-2 hover:shadow-md">
                  <span className="text-xs font-black font-sora text-[#0F2B5C]">{value.title}</span>
                  <span className="text-[11px] text-slate-500 font-bold leading-relaxed">{value.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Important Information Notice */}
          <div className="border border-red-200 bg-red-50/30 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row gap-6 items-start mt-4 shadow-inner">
            <div className="bg-red-500/10 p-3 rounded-xl text-red-700 shrink-0">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div className="flex-1 flex flex-col gap-3">
              <h3 className="text-base font-extrabold font-sora text-red-900 uppercase tracking-wider">Important Information / आवश्यक जानकारी</h3>
              <p className="text-xs md:text-sm text-slate-700 font-bold leading-relaxed">
                BPMA is a <strong className="text-red-900">professional membership organization</strong>. We provide membership, educational programs, professional networking, awareness initiatives, documentation guidance, and continuing professional development support.
              </p>
              <div className="p-4 bg-white/70 border border-red-200/60 rounded-xl">
                <p className="text-xs md:text-sm text-red-800 font-extrabold leading-relaxed">
                  ⚠️ BPMA does not issue Government Registration, Practice Licence, Clinic Licence, Statutory Registration, Clinical Establishment Licence, Trade Licence, or any authorization to practise physiotherapy. Such registrations, licences, and statutory approvals are governed exclusively by the respective Government authorities and applicable laws.
                </p>
              </div>
            </div>
          </div>

          {/* Our Commitment */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 md:p-8 flex flex-col gap-3 items-center text-center mt-4">
            <div className="w-10 h-10 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-600">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-base md:text-lg font-black font-sora text-[#0F2B5C] uppercase tracking-wide">Our Commitment</h3>
            <p className="text-xs md:text-sm text-slate-600 leading-relaxed font-semibold max-w-3xl">
              BPMA remains committed to promoting professionalism, ethical conduct, scientific knowledge, rehabilitation excellence, and continuous professional growth while supporting the development of physiotherapy as an important allied healthcare profession in India.
            </p>
          </div>

        </div>
      </section>

      {/* Governing Board */}
      <section className="py-16 bg-slate-50 border-t border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <h2 className="text-xl md:text-2xl font-black font-sora text-[#0F2B5C] mb-2 uppercase tracking-tight">Governing Board of Trustees</h2>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-12">Leadership guiding the professional standard of physiotherapy</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {boardMembers.map((member, idx) => (
              <div key={idx} className="card-premium p-6 bg-white text-center flex flex-col items-center hover:shadow-xl transition-all duration-300">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1A3A8F] flex items-center justify-center font-black text-xl font-sora mb-4 shadow-inner border border-blue-100/50">
                  <User className="w-6 h-6 text-[#1A3A8F]" />
                </div>
                <h3 className="text-sm font-extrabold font-sora text-slate-800 leading-tight">{member.name}</h3>
                <span className="text-[10px] text-[#0D7377] font-black mt-1.5 uppercase tracking-wider bg-teal-50 px-2 py-0.5 rounded border border-teal-100">{member.role}</span>
                <span className="text-[10px] text-slate-500 font-bold mt-3 leading-tight">{member.qualification}</span>
                <span className="text-[9px] text-slate-400 font-black mt-1 uppercase tracking-wider">{member.experience}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Notary Affidavit Section */}
      <section id="notary" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 text-left">
          <div className="p-8 border border-dashed border-[#C8992A]/50 bg-amber-50/20 rounded-2xl flex flex-col md:flex-row gap-8 items-center">
            
            <div className="flex-grow flex flex-col gap-3">
              <span className="text-[9px] bg-[#C8992A] text-white font-black px-2.5 py-1 rounded-md w-fit uppercase tracking-wider font-sora shadow-sm">
                Legal Document Draft
              </span>
              <h2 className="text-xl md:text-2xl font-black font-sora text-[#0F2B5C] tracking-tight">Notary Affidavit Requirements</h2>
              <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                To activate your central membership, every applicant must print and execute an affidavit on a ₹10 or ₹50 stamp paper, signed by a registered notary public. You can download our standardized blank notary template below, or retrieve your auto-prefilled version from your portal dashboard after membership payment.
              </p>
              <div className="text-[9px] text-[#C8992A] font-bold uppercase mt-1 tracking-wider">
                Required Content: Verification of Degree, Academic Records, and Code of Conduct compliance.
              </div>
            </div>

            <div className="shrink-0 w-full md:w-auto">
              <a 
                href="/api/documents/blank-notary" 
                className="btn-primary flex items-center justify-center gap-2 text-xs px-6 py-3.5 shadow-md hover:shadow-lg transition-all"
              >
                <FileText className="w-4 h-4 text-[#C8992A]" /> Download Notary Template
              </a>
            </div>

          </div>
        </div>
      </section>

      {/* Terms and Privacy Tab/Sections */}
      <section id="terms" className="py-16 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-12 text-left">
          
          {/* Registration Terms */}
          <div className="flex flex-col gap-5">
            <h3 className="text-sm font-extrabold font-sora text-[#0F2B5C] uppercase tracking-wider border-b border-slate-200 pb-2.5 flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#1A3A8F]" />
              Terms of Membership
            </h3>
            <div className="text-xs text-slate-600 space-y-4 font-semibold leading-relaxed">
              <p className="flex gap-2">
                <span className="text-[#1A3A8F] font-bold">1.</span>
                <span>Applicants must hold a Bachelor of Physiotherapy (BPT) degree or higher from a recognized college or university.</span>
              </p>
              <p className="flex gap-2">
                <span className="text-[#1A3A8F] font-bold">2.</span>
                <span>Standard membership is valid for 5 years from date of issuance, after which renewal applications must be submitted.</span>
              </p>
              <p className="flex gap-2">
                <span className="text-[#1A3A8F] font-bold">3.</span>
                <span>The online MCQ exam consists of 30 questions on clinical anatomy, physiology, and practice guidelines. 60% score is mandatory to qualify.</span>
              </p>
              <p className="flex gap-2">
                <span className="text-[#1A3A8F] font-bold">4.</span>
                <span>Misrepresentation of certificates, qualification documents, or marks will lead to immediate blacklist and legal actions.</span>
              </p>
            </div>
          </div>

          {/* Privacy Policy */}
          <div id="privacy" className="flex flex-col gap-5">
            <h3 className="text-sm font-extrabold font-sora text-[#0F2B5C] uppercase tracking-wider border-b border-slate-200 pb-2.5 flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#1B7F4F]" />
              Privacy & Security Policy
            </h3>
            <div className="text-xs text-slate-600 space-y-4 font-semibold leading-relaxed">
              <p className="flex gap-2">
                <span className="text-[#1B7F4F] font-bold">1.</span>
                <span>BPMA is committed to protecting practitioner data. All uploaded documents are stored securely on our cloud storage.</span>
              </p>
              <p className="flex gap-2">
                <span className="text-[#1B7F4F] font-bold">2.</span>
                <span>Selected details (Name, Membership number, qualification, state) are made public under the Practitioners Directory for verification.</span>
              </p>
              <p className="flex gap-2">
                <span className="text-[#1B7F4F] font-bold">3.</span>
                <span>Digital certificates sync with national platforms like DigiLocker using verified mobile numbers and Aadhaar validation keys.</span>
              </p>
              <p className="flex gap-2">
                <span className="text-[#1B7F4F] font-bold">4.</span>
                <span>Payments are processed securely via payment gateways, and BPMA does not store credit card or bank login credentials on its servers.</span>
              </p>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}
