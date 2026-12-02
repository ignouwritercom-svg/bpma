import Link from "next/link";
import { 
  ShieldCheck, 
  Lock, 
  Search, 
  FileText, 
  Download, 
  ChevronRight, 
  ArrowUpRight 
} from "lucide-react";

import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export async function generateMetadata() {
  return generatePageMetadata("digilocker", {
    title: "DigiLocker Integration Guide | BPMA",
    description: "Learn how to fetch, store, and verify your Bhartiye Physiotherapy Medical Association membership certificates in your official DigiLocker account.",
    path: "/digilocker"
  });
}

export const dynamic = "force-dynamic";

export default function DigilockerPage() {
  const steps = [
    { title: "Create DigiLocker Account", desc: "Download the DigiLocker App or go to digilocker.gov.in. Verify your account with Aadhaar number and OTP confirmation." },
    { title: "Search BPMA Issuer", desc: "Go to the Search Documents tab. Search for 'Bhartiye Physiotherapy Medical Association' under the central government/health categories." },
    { title: "Enter Credentials", desc: "Select 'Physiotherapy Practitioner Certificate' or 'Membership ID'. Enter your BPMA Membership Number or Reference ID." },
    { title: "Download Verified PDF", desc: "Click 'Get Document'. Your verified digital certificate will be fetched from the BPMA database and stored permanently in your Issued Documents." }
  ];

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      <JsonLd pageKey="digilocker" />
      
      {/* Header Banner */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-3 relative z-10">
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">DigiLocker Integration Guide</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase">डिजिलॉकर सरकारी प्रमाणपत्र एकीकरण मार्गदर्शिका</p>
        </div>
      </section>

      {/* Guide Content */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col gap-12">
        
        {/* Partnership Announcement */}
        <div className="p-8 border border-[#1B7F4F] bg-emerald-50/25 rounded-2xl flex flex-col md:flex-row gap-6 items-start text-left shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#1B7F4F] text-white flex items-center justify-center shadow-md shrink-0">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div className="flex-grow flex flex-col gap-2">
            <h2 className="text-lg font-black font-sora text-[#0F2B5C]">National Academic Depository (NAD) Synced</h2>
            <p className="text-xs md:text-sm text-slate-600 leading-relaxed font-semibold">
              BPMA membership certificates are legally recognized as digitally signed document credentials under the Information Technology Act, 2000. Once approved by the registry, your certificate status is automatically published to the National Academic Depository (NAD) and synced to your DigiLocker locker.
            </p>
          </div>
        </div>

        {/* Step-by-Step Instructions */}
        <div className="flex flex-col gap-6">
          <div className="text-left border-b border-slate-200 pb-3">
            <h2 className="text-lg font-black font-sora text-[#0F2B5C] uppercase tracking-tight">How to Retrieve Your Digital Credentials</h2>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1 pl-0.5">4 simple steps to pull verified documents to your phone</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {steps.map((step, idx) => (
              <div key={idx} className="card-premium p-6 bg-white flex flex-col gap-4 text-left hover:shadow-lg transition-all duration-300">
                <span className="text-2xl font-black font-sora text-slate-200">0{idx + 1}</span>
                <h3 className="text-sm font-extrabold font-sora text-[#0F2B5C] leading-tight">{step.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Official Links */}
        <div className="border border-slate-200 bg-white p-8 rounded-2xl flex flex-col sm:flex-row gap-6 items-center justify-between text-left shadow-sm">
          <div>
            <h3 className="text-base font-extrabold font-sora text-[#0F2B5C]">Access DigiLocker Portal</h3>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed mt-1">
              Login or register directly on the official Government of India portal to access your issued BPMA certificates.
            </p>
          </div>
          <a 
            href="https://digilocker.gov.in" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="btn-primary inline-flex items-center gap-1.5 text-xs px-6 py-3.5 shrink-0 shadow-md hover:shadow-lg transition-all"
          >
            Launch DigiLocker Portal <ArrowUpRight className="w-4 h-4 text-[#C8992A]" />
          </a>
        </div>

      </section>

    </div>
  );
}
