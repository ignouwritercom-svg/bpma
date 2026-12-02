import Link from "next/link";
import Image from "next/image";

export default function GovernmentBanner() {
  return (
    <div className="w-full border-b-[3px] border-[#D4AF37] shadow-xs relative overflow-hidden bg-white">
      {/* Decorative top gold accent line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] md:h-[3px] bg-[#D4AF37] opacity-80"></div>
      
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4 flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6">
        
        {/* Left Unit: Logo + Left-Aligned Black Headings & MCA Details */}
        <div className="flex flex-row items-center gap-3.5 sm:gap-4.5 md:gap-5.5 lg:gap-7 flex-1 text-left w-full md:w-auto">
          <Link href="/" className="shrink-0 group z-10">
            <div className="w-[75px] h-[75px] sm:w-[95px] sm:h-[95px] md:w-[125px] md:h-[125px] lg:w-[145px] lg:h-[145px] transition-transform duration-300 group-hover:scale-[1.03] flex items-center justify-center">
              <Image
                src="/logo_transparent.png"
                alt="BPMA - Bhartiye Physiotherapy Medical Association"
                width={145}
                height={145}
                className="w-full h-full object-contain filter drop-shadow-md"
                priority
              />
            </div>
          </Link>
          
          {/* Main Left-Aligned Text Block in Solid Crisp Black */}
          <div className="flex flex-col text-left justify-center z-10 flex-1 min-w-0">
            <h1 className="text-lg sm:text-[22px] md:text-[25px] lg:text-[28px] xl:text-[29.5px] font-black font-sora !text-black tracking-[0.01em] leading-tight" style={{ color: '#000000' }}>
              भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन
            </h1>
            <h2 className="text-[10px] sm:text-[13px] md:text-[14.8px] lg:text-[16.5px] xl:text-[17.4px] font-black font-sora !text-black tracking-[0.015em] leading-snug uppercase mt-0.5" style={{ color: '#000000' }}>
              BHARTIYE PHYSIOTHERAPY MEDICAL ASSOCIATION
            </h2>

            {/* MCA Registration Info */}
            <div className="flex flex-col text-left mt-1.5 gap-1">
              <p className="text-[10px] sm:text-[11.5px] md:text-[13px] font-black text-black uppercase tracking-wider leading-tight">
                Registered under the Ministry of Corporate Affairs • Government of India
              </p>

              <div className="hidden sm:flex flex-col text-left">
                <p className="text-[8px] sm:text-[9px] md:text-[10px] font-bold text-slate-800 leading-tight">
                  &quot;अधिनियम, 2013 की धारा 7 की उपधारा (2) तथा धारा 8 की उपधारा (1) और (पंजीकरण) नियम, 2014 के नियम 18 के अनुसार&quot;
                </p>
                <p className="text-[7px] sm:text-[8px] md:text-[9px] font-extrabold text-slate-600 tracking-wider uppercase leading-tight mt-0.5">
                  PURSUANT TO SUB-SECTION (2) OF SECTION 7 AND SUB-SECTION (1) OF SECTION 8 OF THE ACT, 2013 AND RULE 18 OF THE (INCORPORATION) RULES 2014
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Unit: Official DigiLocker Horizontal SVG Badge */}
        <Link href="/digilocker" className="shrink-0 flex items-center justify-center bg-white px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl border border-slate-200 shadow-2xs transition-all duration-300 hover:shadow-xs hover:scale-[1.01] w-full md:w-auto z-10 self-center md:self-auto group">
          <div className="h-10 sm:h-12 md:h-13 w-auto flex items-center justify-center">
            <Image
              src="/digilocker_official.svg"
              alt="DigiLocker - Official National Portal"
              width={180}
              height={56}
              className="h-full w-auto object-contain"
              priority
            />
          </div>
        </Link>

      </div>
    </div>
  );
}
