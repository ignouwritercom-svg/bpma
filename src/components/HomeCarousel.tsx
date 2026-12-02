"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";

const CAROUSEL_SLIDES = [
  {
    image: "/banner_physio1.jpg",
    badge: "Government of India Registered",
    title: "National Membership Authority",
    subtitle: "Bhartiye Physiotherapy Medical Association maintains the centralized registry of verified practitioners.",
    linkText: "Verify Credentials",
    linkUrl: "/verify"
  },
  {
    image: "/banner_physio2.jpg",
    badge: "Official DigiLocker Partner",
    title: "DigiLocker Synced Certificates",
    subtitle: "Your digital membership card and verified credentials sync directly with the National Academic Depository.",
    linkText: "DigiLocker Guide",
    linkUrl: "/digilocker"
  },
  {
    image: "/banner_physio3.jpg",
    badge: "Quality Standards",
    title: "Standardized Practitioner Competency",
    subtitle: "Promoting ethical practice, continuous training, and evidence-based clinical rehabilitation across India.",
    linkText: "Apply For Membership",
    linkUrl: "/register"
  }
];

export default function HomeCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % CAROUSEL_SLIDES.length);
    }, 6000);

    return () => clearInterval(timer);
  }, []);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? CAROUSEL_SLIDES.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
  };

  return (
    <div className="relative w-full h-[180px] sm:h-[260px] md:h-[320px] lg:h-[400px] overflow-hidden bg-slate-900 group">
      
      {/* Slides Wrapper */}
      {CAROUSEL_SLIDES.map((slide, index) => {
        const isActive = index === currentIndex;
        return (
          <div
            key={slide.image}
            className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out ${
              isActive ? "opacity-100 z-10 pointer-events-auto" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            {/* Dark Brand Overlay for Trustworthy Contrast */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F2B5C]/95 via-[#0F2B5C]/65 to-transparent z-25"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F2B5C]/40 via-transparent to-[#0F2B5C]/20 z-25"></div>

            {/* Smooth Zoom Active Image */}
            <img
              src={slide.image}
              alt={slide.title}
              className={`w-full h-full object-cover pointer-events-none transform transition-transform duration-[6000ms] ease-out ${
                isActive ? "scale-105" : "scale-100"
              }`}
            />

            {/* Slide Content Box */}
            <div className="absolute inset-y-0 left-0 z-30 flex items-center max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 w-full text-left">
              <div className="max-w-xl flex flex-col gap-2.5 sm:gap-3.5">
                
                {/* Badge Overlay */}
                <div className="hidden sm:inline-flex items-center gap-1.5 bg-[#C8992A]/90 text-[#0F2B5C] text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-widest w-fit shadow-md">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {slide.badge}
                </div>

                {/* Main Slide Title with explicit !text-white to bypass global H2 color */}
                <h2 className="text-lg sm:text-2xl md:text-3xl lg:text-4xl font-extrabold font-sora !text-white leading-tight tracking-tight drop-shadow-md">
                  {slide.title}
                </h2>

                {/* Slide Subtitle Description with explicit !text-slate-200 */}
                <p className="hidden sm:block text-xs md:text-sm !text-slate-200 leading-relaxed font-medium max-w-lg drop-shadow-sm">
                  {slide.subtitle}
                </p>

                {/* Call to Action Button */}
                <Link
                  href={slide.linkUrl}
                  className="hidden sm:inline-flex items-center gap-2 bg-[#C8992A] hover:bg-amber-600 text-[#0F2B5C] font-black font-sora text-[10px] uppercase tracking-wider px-5 py-2.5 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 w-fit group/btn cursor-pointer"
                >
                  {slide.linkText}
                  <ArrowRight className="w-3.5 h-3.5 text-[#0F2B5C] transform group-hover/btn:translate-x-1 transition-transform" />
                </Link>

              </div>
            </div>
          </div>
        );
      })}

      {/* Navigation Arrows */}
      <button
        onClick={handlePrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-40 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/25 hover:bg-black/50 text-white flex items-center justify-center transition-all cursor-pointer opacity-0 group-hover:opacity-100 hover:scale-105"
        aria-label="Previous Slide"
      >
        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <button
        onClick={handleNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-40 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/25 hover:bg-black/50 text-white flex items-center justify-center transition-all cursor-pointer opacity-0 group-hover:opacity-100 hover:scale-105"
        aria-label="Next Slide"
      >
        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Indicators Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 flex gap-2">
        {CAROUSEL_SLIDES.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
              index === currentIndex
                ? "bg-[#C8992A] scale-125 shadow-md"
                : "bg-white/50 hover:bg-white/80"
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
