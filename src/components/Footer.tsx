import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-grey-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          
          {/* Col 1: BPMA Summary */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-[#D4AF37] shadow-sm flex items-center justify-center bg-white">
                <Image
                  src="/logo_transparent.png"
                  alt="BPMA Logo"
                  width={40}
                  height={40}
                  className="object-contain w-full h-full"
                />
              </div>
              <span className="font-extrabold font-sora text-navy tracking-tight">BPMA INDIA</span>
            </div>
            <p className="text-xs text-grey-600 leading-relaxed font-medium">
              Bhartiye Physiotherapy Medical Association is the central authority for professional physiotherapy practitioner membership, verification, and certification in India.
            </p>
            <div className="flex gap-3 mt-2">
              <span className="text-[10px] bg-green/10 text-green font-bold px-2.5 py-1 rounded">
                🔒 DigiLocker Enabled
              </span>
              <span className="text-[10px] bg-navy/5 text-navy font-bold px-2.5 py-1 rounded">
                🇮🇳 Govt Recognized
              </span>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="text-sm font-bold font-sora text-grey-800 mb-4 tracking-tight uppercase">Quick Links</h4>
            <ul className="flex flex-col gap-2.5">
              <li>
                <Link href="/" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Home Portal</Link>
              </li>
              <li>
                <Link href="/about" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">About Association</Link>
              </li>
              <li>
                <Link href="/apply-partner" className="text-xs font-bold text-[#0F2B5C] hover:text-[#D4AF37] transition-colors">Apply for Partnership</Link>
              </li>
              <li>
                <Link href="/verify" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Document Verification</Link>
              </li>
              <li>
                <Link href="/digilocker" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">DigiLocker Info</Link>
              </li>
              <li>
                <Link href="/news" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Latest News & notices</Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Legal & Docs */}
          <div>
            <h4 className="text-sm font-bold font-sora text-grey-800 mb-4 tracking-tight uppercase">Legal & Library</h4>
            <ul className="flex flex-col gap-2.5">
              <li>
                <Link href="/pre-registration-bills" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Pre-Membership Bills (PDF)</Link>
              </li>
              <li>
                <Link href="/about#notary" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Affidavit / Notary Form</Link>
              </li>
              <li>
                <Link href="/about#terms" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Terms of Membership</Link>
              </li>
              <li>
                <Link href="/about#privacy" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Privacy Policy</Link>
              </li>
              <li>
                <Link href="/contact" className="text-xs text-grey-600 hover:text-navy font-medium transition-colors">Help & FAQ Desk</Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Contact Head Office */}
          <div>
            <h4 className="text-sm font-bold font-sora text-grey-800 mb-4 tracking-tight uppercase">BPMA Head Office</h4>
            <ul className="flex flex-col gap-3">
              <li className="flex gap-2">
                <span className="text-grey-400 shrink-0 text-xs">🏛️</span>
                <span className="text-xs text-grey-600 leading-normal font-medium">
                  Outer Circle, Block N, Connaught Place, New Delhi – 110001, India
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-grey-400 shrink-0 text-xs">✉️</span>
                <span className="text-xs text-grey-600 font-medium">
                  helpbpma@gmail.com<br/>info@bpma.org.in
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-grey-400 shrink-0 text-xs">📞</span>
                <span className="text-xs text-grey-600 font-medium">
                  +91 9990794361
                </span>
              </li>
            </ul>
          </div>

        </div>

        {/* Divider */}
        <div className="border-t border-grey-200 mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[10px] text-grey-600 font-medium">
            © 2026 Bhartiye Physiotherapy Medical Association. All rights reserved.
          </p>
          <div className="flex flex-wrap justify-center sm:justify-end items-center gap-x-4 gap-y-2 text-[10px] text-grey-600 font-medium">
            <span>DigiLocker Official Partner</span>
            <span className="text-grey-200 hidden sm:inline">|</span>
            <span>Secured Payments via Razorpay</span>
            <span className="text-grey-200 hidden sm:inline">|</span>
            <span>Powered by Next.js 16</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
