"use client";

import { SignIn } from "@clerk/nextjs";
import { Fingerprint, Mail, Lock, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { loginAction } from "@/app/actions";

export default function LoginClient({ isMock }: { isMock: boolean }) {
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleMockLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!email || !mobile) {
      setErrorMsg("Please enter both email and mobile/password.");
      return;
    }

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("email", email.trim());
        formData.append("mobile", mobile.trim());
        const res = await loginAction(null, formData);
        if (res && res.error) {
          setErrorMsg(res.error);
        }
      } catch (err: any) {
        setErrorMsg(err.message || "An unexpected login error occurred.");
      }
    });
  };

  return (
    <div className="w-full bg-grey-50 min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 font-dm-sans">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl shadow-lg border border-grey-200">
        
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="mx-auto h-12 w-12 rounded-xl bg-navy/10 flex items-center justify-center text-navy mb-4">
            <Fingerprint className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-extrabold text-navy tracking-tight font-sora">
            BPMA Portal Login
          </h2>
          <p className="mt-2 text-sm text-grey-600">
            Bhartiye Physiotherapy Medical Association
          </p>
          {isMock && (
            <span className="inline-block mt-2 text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-amber-200">
              Mock DB Mode Active
            </span>
          )}
        </div>

        {isMock ? (
          /* Credentials Login form for Mock/Dev environments */
          <form onSubmit={handleMockLogin} className="flex flex-col gap-4 text-left">
            {errorMsg && (
              <div className="p-3 border border-red bg-red/5 text-red rounded-lg text-xs font-semibold leading-relaxed flex gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-grey-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. practitioner@bpma.org.in"
                  className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  disabled={isPending}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Mobile Number (Password)</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-grey-400" />
                <input
                  type="password"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Enter registered mobile number"
                  className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  disabled={isPending}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full py-3 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 mt-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                "Login with Credentials"
              )}
            </button>

            <div className="mt-4 flex flex-col gap-2 text-center">
              <a href="/register" className="text-xs text-navy hover:underline font-semibold">
                Don't have an account? Register here
              </a>
              <a href="/apply-partner" className="text-xs text-[#1A3A8F] hover:underline font-bold bg-[#0F2B5C]/5 py-2 px-3 rounded-lg border border-[#0F2B5C]/10 transition-colors">
                🏛️ Institutional Partner? Apply for BPMA Partnership →
              </a>
            </div>
          </form>
        ) : (
          /* Clerk Sign In Component for production */
          <div className="flex flex-col items-center justify-center py-2 transition-all duration-300">
            <SignIn path="/login" signUpUrl="/register" routing="path" />
            <div className="mt-6 text-center text-xs text-grey-600 max-w-xs mx-auto flex flex-col gap-2">
              <span>Secure authentication verified by Clerk.</span>
              <a href="/apply-partner" className="text-xs text-[#1A3A8F] hover:underline font-bold bg-[#0F2B5C]/5 py-2 px-3 rounded-lg border border-[#0F2B5C]/10 transition-colors">
                🏛️ Institutional Partner? Apply for BPMA Partnership →
              </a>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
