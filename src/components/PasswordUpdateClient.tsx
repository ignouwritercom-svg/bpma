"use client";

import { useState, useTransition } from "react";
import { setUserPasswordAction } from "@/app/actions";

export default function PasswordUpdateClient({ 
  initialHasPassword,
  currentMobile
}: { 
  initialHasPassword: boolean;
  currentMobile: string;
}) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [hasPassword, setHasPassword] = useState(initialHasPassword);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || password.trim().length < 6) {
      setMessage({ type: "error", text: "Password must be at least 6 characters long." });
      return;
    }

    startTransition(async () => {
      try {
        const res = await setUserPasswordAction(password.trim());
        if (res.success) {
          setMessage({ type: "success", text: "Login password updated successfully!" });
          setHasPassword(true);
          setPassword("");
        } else {
          setMessage({ type: "error", text: "Failed to update password." });
        }
      } catch (err: any) {
        setMessage({ type: "error", text: err.message || "An unexpected error occurred." });
      }
    });
  };

  return (
    <div className="card-premium p-6 md:p-8 bg-white text-left flex flex-col gap-6">
      <div className="border-b border-grey-200 pb-3">
        <h2 className="text-sm font-black font-sora text-navy uppercase tracking-tight">
          🔐 Credentials & Password Settings
        </h2>
        <p className="text-[10px] text-grey-500 font-semibold uppercase tracking-wider mt-0.5">
          Configure a custom login password for credentials login
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {/* Status display */}
        <div className={`p-4 rounded-lg border text-xs font-semibold leading-relaxed ${
          hasPassword 
            ? "bg-green/5 border-green/20 text-green-700" 
            : "bg-gold/5 border-gold/20 text-gold-800"
        }`}>
          {hasPassword ? (
            <div className="flex items-center gap-2">
              <span className="text-base">✅</span>
              <div>
                <strong>Custom Password Configured:</strong> You can log in using your registered email and your custom password.
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-base">⚠️</span>
              <div>
                <strong>No Custom Password Set:</strong> You haven't setup a custom password yet. 
                Currently, your default login password is your registered mobile number: <span className="font-mono bg-white/60 px-1.5 py-0.5 rounded border border-gold/10 font-bold">{currentMobile}</span>.
              </div>
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 max-w-md">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-grey-600 font-bold uppercase">
              Set New Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a secure password (min 6 characters)"
                className="w-full pl-3 pr-10 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-grey-500 hover:text-navy text-xs font-bold"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="btn-primary w-fit text-xs px-6 py-2.5 transition-all disabled:opacity-50"
          >
            {isPending ? "Updating..." : "Save New Password"}
          </button>
        </form>

        {/* Message */}
        {message && (
          <div className={`text-xs font-bold ${
            message.type === "success" ? "text-green" : "text-red"
          }`}>
            {message.type === "success" ? "✅" : "❌"} {message.text}
          </div>
        )}
      </div>
    </div>
  );
}
