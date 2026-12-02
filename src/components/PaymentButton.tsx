"use client";

import { useTransition } from "react";
import { processRealPaymentAction } from "@/app/actions";
import { useRouter } from "next/navigation";

export default function PaymentButton({ applicationId, amount }: { applicationId: string; amount: number }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpayPay = async () => {
    const scriptLoaded = await loadRazorpay();
    if (!scriptLoaded) {
      alert("Failed to load Razorpay checkout SDK. Please check your internet connection.");
      return;
    }

    // Default target live key as fallback
    const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_live_RIcWf7xKmmqO7R";

    const options = {
      key,
      amount: amount * 100, // paise
      currency: "INR",
      name: "BPMA",
      description: "BPMA Members Fee",
      image: "https://bpma.org.in/wp-content/uploads/2024/02/cropped-bpma-logo.png",
      handler: function (response: any) {
        if (response.razorpay_payment_id) {
          startTransition(async () => {
            try {
              const result = await processRealPaymentAction(applicationId, response.razorpay_payment_id);
              if (result.success) {
                alert("Payment Completed Successfully!\nYour fee receipt is generated, and a confirmation email has been sent.");
                router.push("/dashboard");
              }
            } catch (err: any) {
              alert(err.message || "Payment processing failed. Please contact support.");
            }
          });
        } else {
          alert("Payment validation failed. Please try again.");
        }
      },
      theme: {
        color: "#1A3A8F",
      },
    };

    try {
      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        alert(response.error.description || "Payment failed.");
      });
      rzp.open();
    } catch (e) {
      alert("Could not initiate Razorpay checkout.");
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full mt-4">
      
      {/* Razorpay Gateway */}
      <button
        onClick={handleRazorpayPay}
        disabled={isPending}
        className="w-full py-3.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer disabled:opacity-50 text-center flex items-center justify-center gap-2"
      >
        {isPending ? (
          <>
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            Redirecting to Secure Gateway...
          </>
        ) : (
          `Pay Securely via Razorpay — ₹${amount.toLocaleString("en-IN")}`
        )}
      </button>

    </div>
  );
}
