"use client";

import { SignUp } from "@clerk/nextjs";
import { Fingerprint, User, Mail, Phone, MapPin, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { registerAction } from "@/app/actions";

export default function RegisterClient({ isMock }: { isMock: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [state, setState] = useState("Delhi");
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleMockRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name || !email || !mobile || !state) {
      setErrorMsg("Please fill in all fields.");
      return;
    }

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("name", name.trim());
        formData.append("email", email.trim());
        formData.append("mobile", mobile.trim());
        formData.append("state", state.trim());
        
        const res = await registerAction(null, formData);
        if (res && res.error) {
          setErrorMsg(res.error);
        }
      } catch (err: any) {
        setErrorMsg(err.message || "An unexpected registration error occurred.");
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
            BPMA Portal Membership
          </h2>
          <p className="mt-2 text-sm text-grey-600">
            Create an official practitioner account
          </p>
          {isMock && (
            <span className="inline-block mt-2 text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-amber-200">
              Mock DB Mode Active
            </span>
          )}
        </div>

        {isMock ? (
          /* Credentials Registration form for Mock/Dev environments */
          <form onSubmit={handleMockRegister} className="flex flex-col gap-4 text-left">
            {errorMsg && (
              <div className="p-3 border border-red bg-red/5 text-red rounded-lg text-xs font-semibold leading-relaxed flex gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-grey-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. John Doe (PT)"
                  className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  disabled={isPending}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-grey-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john.doe@gmail.com"
                  className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  disabled={isPending}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Mobile Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-grey-400" />
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  disabled={isPending}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">State</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-grey-400" />
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold cursor-pointer appearance-none"
                  disabled={isPending}
                  required
                >
                  <option value="Delhi">Delhi</option>
                  <option value="Haryana">Haryana</option>
                  <option value="Punjab">Punjab</option>
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Karnataka">Karnataka</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="Other">Other</option>
                </select>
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
                  Creating Account...
                </>
              ) : (
                "Register Member"
              )}
            </button>

            <div className="mt-4 text-center">
              <a href="/login" className="text-xs text-navy hover:underline font-semibold">
                Already have an account? Login here
              </a>
            </div>
          </form>
        ) : (
          /* Clerk Sign Up Component for production */
          <div className="flex flex-col items-center justify-center py-2 transition-all duration-300">
            <SignUp path="/register" signInUrl="/login" routing="path" />
            <div className="mt-6 text-center text-xs text-grey-600 max-w-xs mx-auto">
              Secure membership and verification managed by Clerk.
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
