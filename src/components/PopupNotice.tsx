"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, Phone, ShieldCheck, X } from "lucide-react";

interface NoticeData {
  id: string;
  title: string;
  titleHindi?: string | null;
  content: string;
  contentHindi?: string | null;
  type: string;
}

export default function PopupNotice({ notice }: { notice: NoticeData | null }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!notice) return;
    
    // Check if user has already dismissed this specific notice in this session
    const dismissed = sessionStorage.getItem(`bpma_popup_dismissed_${notice.id}`);
    if (!dismissed) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [notice]);

  if (!notice || !isVisible) return null;

  const handleClose = () => {
    setIsVisible(false);
    sessionStorage.setItem(`bpma_popup_dismissed_${notice.id}`, "true");
  };

  const formatText = (text: string | null | undefined) => {
    if (!text) return "";
    const normalized = text.replace(/\*\*/g, "*");
    const parts = normalized.split("*");
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return (
          <strong key={index} className="font-extrabold text-white bg-white/15 px-1 py-0.5 rounded select-all">
            {part}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300">
      <div 
        className="w-full max-w-2xl bg-[#0F2B5C] rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* 🔴 Top Red Strip */}
        <div className="bg-[#D92D20] text-white px-5 py-3 flex justify-between items-center border-b border-white/10">
          <span className="font-sora font-extrabold text-xs md:text-sm tracking-wider flex items-center gap-2">
            <span className="animate-pulse">📢</span> IMPORTANT ANNOUNCEMENT
          </span>
          <button 
            onClick={handleClose}
            className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition-colors cursor-pointer text-xs font-bold font-sora"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 🔵 Blue Notice Box Content (White Text) */}
        <div className="p-6 md:p-8 flex flex-col gap-6 overflow-y-auto max-h-[75vh]">
          
          {/* Header & DigiLocker Verified Badge */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div className="flex-1">
              <div className="text-lg md:text-xl font-black font-sora !text-white leading-snug">
                {notice.title}
              </div>
              {notice.titleHindi && (
                <div className="text-sm md:text-base font-extrabold font-sora !text-[#D4AF37] leading-snug mt-1.5">
                  {notice.titleHindi}
                </div>
              )}
            </div>
            {/* DigiLocker Verified Badge */}
            <div className="flex items-center gap-1.5 bg-white/10 border border-[#D4AF37]/45 px-3 py-1.5 rounded-xl self-start shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <div className="flex flex-col">
                <span className="text-[9px] font-black text-white leading-none">DigiLocker</span>
                <span className="text-[8px] font-bold text-[#D4AF37] leading-none uppercase tracking-wide">Verified Portal</span>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/10" />

          {/* Hindi Notification Section */}
          {notice.contentHindi && (
            <div className="bg-white/5 border border-white/15 rounded-xl p-4 md:p-5 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider font-sora">
                <span>🇮🇳</span> हिन्दी विवरण
              </div>
              <p className="text-xs md:text-sm text-white/95 leading-relaxed font-semibold font-sora whitespace-pre-line">
                {formatText(notice.contentHindi)}
              </p>
            </div>
          )}

          {/* English Notification Section */}
          <div className="bg-white/5 border border-white/15 rounded-xl p-4 md:p-5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider font-sora">
              <span>🇬🇧</span> English Details
            </div>
            <p className="text-xs md:text-sm text-white/90 leading-relaxed font-medium font-sora whitespace-pre-line">
              {formatText(notice.content)}
            </p>
          </div>

          {/* Support Contacts (Highlighted separately with Icons) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Email Support */}
            <div className="bg-white/5 hover:bg-white/10 border border-white/15 hover:border-white/25 transition-all rounded-xl p-4 flex items-center gap-3">
              <div className="bg-[#D4AF37]/15 p-2 rounded-lg text-[#D4AF37]">
                <Mail className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-white/60 font-bold uppercase tracking-wider">Email Support</span>
                <a href="mailto:helpbpma@gmail.com" className="text-xs md:text-sm text-white font-extrabold hover:underline">
                  helpbpma@gmail.com
                </a>
              </div>
            </div>

            {/* Helpline */}
            <div className="bg-white/5 hover:bg-white/10 border border-white/15 hover:border-white/25 transition-all rounded-xl p-4 flex items-center gap-3">
              <div className="bg-[#D4AF37]/15 p-2 rounded-lg text-[#D4AF37]">
                <Phone className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-white/60 font-bold uppercase tracking-wider">Helpline</span>
                <a href="tel:+919990794361" className="text-xs md:text-sm text-white font-extrabold hover:underline">
                  +91 9990794361
                </a>
              </div>
            </div>
          </div>

          {/* 🟢 Green CTA Button */}
          <div className="mt-2 flex flex-col gap-2.5">
            <Link
              href="/register"
              onClick={handleClose}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black font-sora text-xs md:text-sm text-center rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 hover:shadow-emerald-900/30 flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
            >
              Apply Membership Online
            </Link>
            <button
              onClick={handleClose}
              className="w-full py-2 text-[11px] font-bold text-white/40 hover:text-white/70 font-sora text-center uppercase tracking-wider transition-colors cursor-pointer"
            >
              Continue to Website / वेबसाइट पर जाएँ
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
