import Link from "next/link";
import Image from "next/image";
import { getCurrentUserSession } from "@/lib/auth";
import { db } from "@/lib/db";
import NavbarClient from "./NavbarClient";

export default async function Navbar() {
  let dynamicPages: { title: string; slug: string }[] = [];
  let session = null;

  try {
    const [sessionResult, pages] = await Promise.all([
      getCurrentUserSession(),
      db.page.findMany()
    ]);
    session = sessionResult;
    dynamicPages = (pages || [])
      .filter((p: any) => p.isActive)
      .map((p: any) => ({
        title: p.title,
        slug: p.slug
      }));
  } catch (err) {
    console.error("Error fetching navbar data:", err);
    // If one of them failed, try to fallback to session if possible
    try {
      session = await getCurrentUserSession();
    } catch {}
  }

  // Fallback to mockDb pages for navbar if primary DB has no custom pages
  if (dynamicPages.length === 0) {
    try {
      const { mockDb } = require("@/lib/db");
      const fallbackPages = await mockDb.page.findMany();
      dynamicPages = (fallbackPages || [])
        .filter((p: any) => p.isActive)
        .map((p: any) => ({
          title: p.title,
          slug: p.slug
        }));
    } catch (mockErr) {
      console.error("Failed to load navbar mock pages fallback:", mockErr);
    }
  }

  return (
    <header className="w-full bg-[#0F2B5C] border-b border-[#D4AF37] sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14">
          
          {/* Logo Brand */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#D4AF37] shadow-md group-hover:scale-105 transition-transform duration-200 bg-white">
              <Image
                src="/logo_transparent.png"
                alt="BPMA Logo"
                width={40}
                height={40}
                className="object-contain w-full h-full"
                priority
              />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-white font-black font-sora text-sm tracking-tight leading-none">BPMA</span>
              <span className="text-[7.5px] text-white/75 font-bold tracking-wider uppercase leading-none mt-0.5">National Membership</span>
            </div>
          </Link>

          {/* Client Navigation Wrapper */}
          <NavbarClient 
            session={session} 
            isMock={!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY} 
            dynamicPages={dynamicPages}
          />
        </div>
      </div>
    </header>
  );
}
