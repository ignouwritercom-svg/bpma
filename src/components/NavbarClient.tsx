"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions";
import { useClerk } from "@clerk/nextjs";

// Helper component that safely encapsulates the Clerk signOut hook.
// This is only rendered when Clerk is active (not in mock mode).
function ClerkSignOutButton({ 
  className, 
  children,
  onClick
}: { 
  className?: string; 
  children?: React.ReactNode;
  onClick?: () => void;
}) {
  const { signOut } = useClerk();

  const handleLogout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (onClick) onClick();
    try {
      await signOut();
    } catch (err) {
      console.error("Clerk signOut error:", err);
    }
    await logoutAction();
    window.location.href = "/";
  };

  return (
    <form onSubmit={handleLogout} className={className ? "w-full" : ""}>
      <button
        type="submit"
        className={className || "text-xs px-3 py-1.5 border border-red-400 text-red-400 hover:bg-red-500/10 rounded-lg font-sora font-semibold transition-colors cursor-pointer"}
      >
        {children || "Sign Out"}
      </button>
    </form>
  );
}

export default function NavbarClient({ 
  session, 
  isMock,
  dynamicPages = []
}: { 
  session: any; 
  isMock: boolean;
  dynamicPages?: { title: string; slug: string }[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const handleMockLogout = async (e: React.FormEvent) => {
    e.preventDefault();
    await logoutAction();
    window.location.href = "/";
  };

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "About Us", href: "/about" },
    { name: "Apply Partner", href: "/apply-partner" },
    { name: "Verify", href: "/verify" },
    { name: "DigiLocker", href: "/digilocker" },
    { name: "News", href: "/news" },
    { name: "Blog", href: "/blog" },
    { name: "Legal Bills", href: "/pre-registration-bills" },
    { name: "Contact", href: "/contact" },
    { name: "Know More", href: "/know-more" }
  ];

  return (
    <>
      {/* Desktop Menu */}
      <nav className="hidden lg:flex items-center gap-6">
        {navLinks.map((link) => {
          const isActive = pathname === link.href || (link.href === "/know-more" && (dynamicPages || []).some(p => pathname === `/${p.slug}`));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-semibold font-sora transition-colors duration-200 py-1 border-b-2 ${
                isActive 
                  ? "border-[#D4AF37] text-[#D4AF37]" 
                  : "border-transparent text-white/90 hover:text-[#D4AF37] hover:border-[#D4AF37]/50"
              }`}
            >
              {link.name}
            </Link>
          );
        })}
      </nav>

      {/* CTA Actions (Desktop) */}
      <div className="hidden lg:flex items-center gap-3">
        {session ? (
          <div className="flex items-center gap-3">
            <Link
              href={
                session.role === "admin"
                  ? "/admin"
                  : session.role === "partner"
                  ? "/partner"
                  : "/dashboard"
              }
              className="text-xs px-4 py-2 bg-[#D4AF37] text-black hover:bg-[#c29e2e] rounded-lg font-sora font-black transition-all shadow-sm"
            >
              {session.role === "admin"
                ? "Admin Panel"
                : session.role === "partner"
                ? "Partner Portal"
                : "My Dashboard"}
            </Link>
            {isMock ? (
              <form onSubmit={handleMockLogout}>
                <button
                  type="submit"
                  className="text-xs px-3 py-1.5 border border-red-400 text-red-400 hover:bg-red-500/10 rounded-lg font-sora font-semibold transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </form>
            ) : (
              <ClerkSignOutButton />
            )}
          </div>
        ) : (
          <>
            <Link
              href="/login"
              className="text-xs px-4 py-2 border border-white/40 text-white hover:bg-white hover:text-black rounded-lg font-sora font-semibold transition-colors"
            >
              Portal Login
            </Link>
            <Link
              href="/register"
              className="text-xs px-4 py-2 bg-[#D4AF37] text-black hover:bg-[#c29e2e] rounded-lg font-sora font-black transition-all shadow-sm"
            >
              New Membership
            </Link>
          </>
        )}
      </div>

      {/* Mobile Hamburger Button */}
      <div className="lg:hidden flex items-center">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="text-white hover:text-[#D4AF37] focus:outline-none p-2 rounded-lg hover:bg-white/10"
          aria-label="Toggle Menu"
        >
          <svg className="h-6 w-6" stroke="currentColor" fill="none" viewBox="0 0 24 24">
            {isOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div className="lg:hidden fixed inset-x-0 top-14 bottom-0 bg-black/40 z-30 transition-opacity overflow-y-auto" onClick={() => setIsOpen(false)}>
          <div 
            className="w-full max-h-full overflow-y-auto bg-white border-b border-grey-200 p-6 flex flex-col gap-4 shadow-xl animate-in slide-in-from-top duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="flex flex-col gap-3">
              {navLinks.map((link) => {
                const isActive = pathname === link.href || (link.href === "/know-more" && (dynamicPages || []).some(p => pathname === `/${p.slug}`));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    className={`text-base font-semibold font-sora py-1 transition-colors ${
                      isActive ? "text-navy font-bold" : "text-grey-800 hover:text-navy"
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            <div className="h-px bg-grey-200 my-2"></div>

            <div className="flex flex-col gap-2">
              {session ? (
                <>
                  <Link
                    href={
                      session.role === "admin"
                        ? "/admin"
                        : session.role === "partner"
                        ? "/partner"
                        : "/dashboard"
                    }
                    onClick={() => setIsOpen(false)}
                    className="w-full text-center py-2.5 bg-navy text-white rounded-lg font-sora font-semibold text-sm shadow-sm"
                  >
                    {session.role === "admin"
                      ? "Admin Panel"
                      : session.role === "partner"
                      ? "Partner Portal"
                      : "Go to Dashboard"}
                  </Link>
                  {isMock ? (
                    <form onSubmit={handleMockLogout} className="w-full">
                      <button
                        type="submit"
                        className="w-full text-center py-2.5 border border-red text-red rounded-lg font-sora font-semibold text-sm hover:bg-red/5 cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </form>
                  ) : (
                    <ClerkSignOutButton 
                      className="w-full"
                      onClick={() => setIsOpen(false)}
                    >
                      <span className="w-full text-center text-sm font-semibold">Sign Out</span>
                    </ClerkSignOutButton>
                  )}
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setIsOpen(false)}
                    className="w-full text-center py-2.5 border border-navy text-navy rounded-lg font-sora font-semibold text-sm hover:bg-grey-50"
                  >
                    Portal Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsOpen(false)}
                    className="w-full text-center py-2.5 bg-navy text-white rounded-lg font-sora font-semibold text-sm hover:bg-navy/95 shadow-sm"
                  >
                    New Membership
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
