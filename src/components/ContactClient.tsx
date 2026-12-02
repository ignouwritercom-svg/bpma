"use client";

import { useState } from "react";
import { 
  Building, 
  Mail, 
  Phone, 
  Clock, 
  CheckCircle, 
  HelpCircle, 
  ArrowRight, 
  Send, 
  ShieldCheck 
} from "lucide-react";
import { submitContactQueryAction } from "@/app/actions";

export default function ContactClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const res = await submitContactQueryAction({
        name,
        email,
        phone,
        subject,
        message
      });

      if (res.success) {
        setSubmitted(true);
        setName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
      } else {
        setErrorMsg(res.error || "Failed to submit ticket. Please try again.");
      }
    } catch (err: any) {
      setErrorMsg("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };


  const faqs = [
    { q: "How long does document verification take?", a: "Standard verification takes up to 15 working days once the eligibility exam is successfully passed." },
    { q: "What is the minimum score required in the eligibility exam?", a: "Applicants must answer at least 60% of the questions correctly (18 out of 30 questions) within 30 minutes to pass." },
    { q: "Can I renew my membership online?", a: "Yes, you will receive an email reminder before expiry and can submit a renewal request directly from the dashboard." },
  ];

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      
      {/* Header Banner */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-3 relative z-10">
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">Contact Support Desk</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase">भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन — सहायता डेस्क</p>
        </div>
      </section>

      {/* Main Grid */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 text-left">
        
        {/* Left Col (7/12) - Form & FAQs */}
        <div className="lg:col-span-7 flex flex-col gap-10">
          
          {/* Query Form */}
          <div className="card-premium p-6 md:p-8 bg-white flex flex-col gap-5 shadow-md hover:shadow-lg transition-all duration-300">
            <h2 className="text-lg font-black font-sora text-[#0F2B5C] uppercase tracking-tight flex items-center gap-2">
              <Send className="w-5 h-5 text-[#1A3A8F] shrink-0" />
              Submit Help Desk Ticket
            </h2>
            
            {submitted ? (
              <div className="p-5 border border-[#1B7F4F] bg-emerald-50/35 rounded-xl flex gap-3.5 items-start">
                <CheckCircle className="w-5 h-5 text-[#1B7F4F] shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-xs font-black text-[#1B7F4F] uppercase tracking-wider">Ticket Submitted Successfully</span>
                  <span className="text-[11px] text-slate-600 font-bold mt-1 leading-relaxed">
                    We will review your query and reply to your registered email address within 24-48 hours.
                  </span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-0.5">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Dr. Kumar"
                      className="px-3.5 py-2.5 text-xs bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1A3A8F] focus:bg-white text-slate-800 font-semibold transition-all"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-0.5">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. name@domain.com"
                      className="px-3.5 py-2.5 text-xs bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1A3A8F] focus:bg-white text-slate-800 font-semibold transition-all"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-0.5">Mobile Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 9999999999"
                      className="px-3.5 py-2.5 text-xs bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1A3A8F] focus:bg-white text-slate-800 font-semibold transition-all"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-0.5">Subject / Category</label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Document upload error"
                      className="px-3.5 py-2.5 text-xs bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1A3A8F] focus:bg-white text-slate-800 font-semibold transition-all"
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-0.5">Detailed Query / Message</label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    placeholder="Describe your issue or query in detail..."
                    className="px-3.5 py-2.5 text-xs bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1A3A8F] focus:bg-white text-slate-800 font-medium transition-all"
                    required
                  ></textarea>
                </div>

                {errorMsg && (
                  <div className="p-3 border border-red-200 bg-red-50 text-red-700 text-xs font-bold rounded-lg">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#1A3A8F] text-white text-xs font-black font-sora py-3 rounded-lg hover:bg-opacity-90 transition-all shadow-md cursor-pointer mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting Ticket..." : "Submit Support Ticket"} 
                  {!isSubmitting && <ArrowRight className="w-3.5 h-3.5 text-[#C8992A]" />}
                </button>
              </form>
            )}
          </div>

          {/* FAQs */}
          <div className="flex flex-col gap-5">
            <h3 className="text-base font-extrabold font-sora text-[#0F2B5C] uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
              <HelpCircle className="w-5 h-5 text-[#1A3A8F] shrink-0" />
              Frequently Asked Questions
            </h3>
            <div className="flex flex-col gap-4">
              {faqs.map((faq, idx) => (
                <div key={idx} className="card-premium p-5 flex flex-col gap-1 hover:border-slate-300 transition-all duration-300">
                  <h4 className="text-xs font-black font-sora text-slate-800">Q: {faq.q}</h4>
                  <p className="text-xs text-slate-600 font-semibold leading-relaxed mt-1.5 pl-3 border-l-2 border-[#1A3A8F]/40">A: {faq.a}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Col (5/12) - Head Office Details */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Head Office Card */}
          <div className="card-premium p-6 bg-white border-t-4 border-t-[#1A3A8F] flex flex-col gap-5 shadow-md">
            <h3 className="text-sm font-extrabold font-sora text-[#0F2B5C] uppercase tracking-wider border-b border-slate-200 pb-2 flex items-center gap-2">
              <Building className="w-4 h-4 text-[#1A3A8F] shrink-0" />
              BPMA Head Office
            </h3>
            
            <div className="flex flex-col gap-4.5 text-xs text-slate-600 font-bold leading-relaxed">
              <div className="flex gap-3 items-start">
                <Building className="text-slate-400 w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block text-[10px] uppercase tracking-wider text-slate-400">New Delhi Office:</strong>
                  Outer Circle, Block N, Connaught Place, New Delhi – 110001, India
                </div>
              </div>
              <div className="flex gap-3 items-start">
                <Mail className="text-slate-400 w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block text-[10px] uppercase tracking-wider text-slate-400">Registrar & Email:</strong>
                  helpbpma@gmail.com<br/>info@bpma.org.in
                </div>
              </div>
              <div className="flex gap-3 items-start">
                <Phone className="text-slate-400 w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 block text-[10px] uppercase tracking-wider text-slate-400">Helpline:</strong>
                  +91 9990794361
                </div>
              </div>
            </div>
          </div>

          {/* Helpdesk Notice */}
          <div className="card-premium p-6 border border-[#D4AF37]/30 bg-amber-50/20 flex flex-col gap-3">
            <h4 className="text-xs font-black font-sora text-[#C8992A] uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#C8992A] shrink-0" />
              Verification Timings
            </h4>
            <p className="text-[10px] text-slate-600 font-semibold leading-relaxed">
              Helpdesk support is available Monday to Friday from 10:00 AM to 5:00 PM IST. Query emails sent during weekends will be processed on the next working day.
            </p>
          </div>

        </div>

      </section>

    </div>
  );
}
