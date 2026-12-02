import type { Metadata } from "next";
import { Sora, DM_Sans } from "next/font/google";
import "./globals.css";
import GovernmentBanner from "@/components/GovernmentBanner";
import Ticker from "@/components/Ticker";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ClerkProvider } from "@clerk/nextjs";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Bhartiye Physiotherapy Medical Association | Official Council",
    template: "%s | BPMA"
  },
  description: "Official membership and certification portal of BPMA, India's leading association for BPT graduates. DigiLocker enabled central registry.",
  keywords: ["Physiotherapy membership", "BPMA membership", "India physiotherapy council", "BPT membership", "Physiotherapy certificate"],
  icons: {
    icon: "/logo_transparent.png",
    shortcut: "/logo_transparent.png",
    apple: "/logo_transparent.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = (
    <html lang="en" className={`${sora.variable} ${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-grey-800 font-dm-sans">
        {/* Government Banner */}
        <GovernmentBanner />
        
        {/* Sticky Main Navigation */}
        <Navbar />

        {/* Announcement Ticker */}
        <Ticker />
        
        {/* Main Content Area */}
        <main className="flex-grow flex flex-col">{children}</main>
        
        {/* Global Footer */}
        <Footer />
      </body>
    </html>
  );

  const hasClerkKey = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!hasClerkKey) {
    return content;
  }

  return (
    <ClerkProvider
      appearance={{
        options: {
          logoImageUrl: "/logo_transparent.png"
        }
      }}
    >
      {content}
    </ClerkProvider>
  );
}
