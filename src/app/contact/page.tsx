import ContactClient from "@/components/ContactClient";
import { generatePageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return generatePageMetadata("contact", {
    title: "Contact Support Desk | Bhartiye Physiotherapy Medical Association",
    description: "Contact the support helpdesk at the Bhartiye Physiotherapy Medical Association. Submit a ticket or find contact numbers and office addresses.",
    path: "/contact"
  });
}

export default function ContactPage() {
  return (
    <>
      <JsonLd pageKey="contact" />
      <ContactClient />
    </>
  );
}
