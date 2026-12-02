import ApplyPartnerClient from "@/components/ApplyPartnerClient";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apply for BPMA Partnership | Bhartiye Physiotherapy Medical Association",
  description: "Colleges, Universities, Paramedical Institutes, Institutions, Boards, and Healthcare Organizations can apply for BPMA Partnership for educational and academic collaboration.",
};

export default function ApplyPartnerPage() {
  return <ApplyPartnerClient />;
}
