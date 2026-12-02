import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { getCoursePrice } from "@/app/actions";
import Link from "next/link";
import PaymentButton from "@/components/PaymentButton";

export const dynamic = "force-dynamic";

export default async function PaymentPage() {
  const session = await getCurrentUserSession();
  if (!session) {
    redirect("/login");
  }

  // Fetch application details robustly
  const { dbUser, app } = await resolveUserAndApplication(session);

  if (!app) {
    redirect("/dashboard");
  }

  // Safeguard: If application is in draft or rejected, redirect back to form
  if (app.status === "DRAFT" || app.status === "REJECTED") {
    redirect("/dashboard/application");
  }

  // Safeguard: User should be in SUBMITTED state to pay. If they are in EXAM_PENDING, UNDER_REVIEW, APPROVED, etc., they have already paid.
  if (app.status !== "SUBMITTED") {
    return (
      <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-16 px-4">
        <div className="max-w-md mx-auto card-premium p-8 bg-white text-center flex flex-col gap-4">
          <span className="text-3xl">✅</span>
          <h2 className="text-lg font-black font-sora text-navy">Payment Already Completed</h2>
          <p className="text-xs text-grey-600 leading-relaxed font-medium">
            Your membership fee has already been paid successfully. Current application status is <strong className="text-navy">{app.status}</strong>.
          </p>
          <Link href="/dashboard" className="btn-primary text-xs py-2.5 mt-2">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Fetch settings in a single query
  const settings = await db.setting.findMany();

  // Get course prices from settings
  const coursePricesSetting = settings.find(s => s.key === "course_prices");
  let prices: Record<string, number> = {};
  if (coursePricesSetting && coursePricesSetting.value) {
    try {
      prices = JSON.parse(coursePricesSetting.value);
    } catch (e) {
      console.error("Failed to parse course_prices:", e);
    }
  }

  // Determine base amount
  const q = (app.qualification || "").toUpperCase().trim();
  let baseAmount = 9750;
  if (prices && prices[q] !== undefined) {
    baseAmount = Number(prices[q]);
  } else {
    if (q === "MPT" || q === "MOT" || q === "PHD" || q.startsWith("M")) baseAmount = 12500;
    else if (q === "CPT" || q === "PTA" || q.startsWith("C")) baseAmount = 6500;
    else if (q.startsWith("D")) baseAmount = 8500;
    else if (q.startsWith("B")) baseAmount = 9750;
  }

  // Get lifetime addon
  const addonSetting = settings.find(s => s.key === "lifetime_addon");
  const lifetimeAddon = addonSetting && addonSetting.value ? Number(addonSetting.value) : 5000;

  const totalAmount = baseAmount + (app.isLifetime ? lifetimeAddon : 0);

  return (
    <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-10">
      <div className="max-w-xl mx-auto px-4 flex flex-col gap-6">
        
        {/* Banner */}
        <div className="text-left">
          <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase">
            Secured Pay Desk
          </span>
          <h1 className="text-2xl font-black font-sora text-navy mt-1">
            BPMA Members Fee Invoice
          </h1>
          <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
            Complete payment to unlock your eligibility examination
          </p>
        </div>

        {/* Invoice details */}
        <div className="card-premium p-6 md:p-8 bg-white flex flex-col gap-6 text-left">
          
          <div>
            <h3 className="text-xs font-black font-sora text-grey-800 uppercase tracking-wider mb-3">Invoice Details</h3>
            <div className="grid grid-cols-2 gap-y-2.5 text-xs text-grey-600 font-semibold">
              <div>Applicant Name:</div>
              <div className="text-grey-800 text-right">{app.fullName.toUpperCase()}</div>
              <div>Reference ID:</div>
              <div className="text-grey-800 text-right font-mono">{app.refId}</div>
              <div>Category:</div>
              <div className="text-grey-800 text-right">{app.membershipType} Practitioner</div>
            </div>
          </div>

          <div className="h-px bg-grey-200"></div>

          {/* Pricing breakdown */}
          <div>
            <h3 className="text-xs font-black font-sora text-grey-800 uppercase tracking-wider mb-3">Fee Breakdown</h3>
            <div className="flex flex-col gap-2.5 text-xs font-medium text-grey-600">
              <div className="flex justify-between">
                <span>Enrollment Fee ({app.qualification})</span>
                <span className="text-grey-800 font-semibold">₹{baseAmount.toFixed(2)}</span>
              </div>
              {app.isLifetime && (
                <div className="flex justify-between">
                  <span>Lifetime Membership Add-on</span>
                  <span className="text-grey-800 font-semibold">₹{lifetimeAddon.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Central Processing Charges (GST Inclusive)</span>
                <span className="text-grey-800 font-semibold">₹0.00</span>
              </div>
            </div>
          </div>

          <div className="h-px bg-grey-200"></div>

          {/* Subtotal */}
          <div className="flex justify-between items-center text-xs font-bold text-grey-800">
            <span>Total Payable Amount:</span>
            <span className="text-navy text-base font-black font-sora">₹{totalAmount.toFixed(2)}</span>
          </div>

          {/* Checkout Button Component */}
          <PaymentButton applicationId={app.id} amount={totalAmount} />

          {/* Security details */}
          <div className="text-center flex flex-col gap-1.5 mt-2 bg-grey-50 p-4 rounded-lg border border-grey-200">
            <span className="text-[10px] font-bold text-green">🔒 Secured 256-Bit SSL Gateway</span>
            <span className="text-[9px] text-grey-600 font-medium leading-relaxed">
              Payments are processed through official banking networks. Credit cards, Debit cards, Net banking, and UPI are supported.
            </span>
          </div>

        </div>

      </div>
    </div>
  );
}
