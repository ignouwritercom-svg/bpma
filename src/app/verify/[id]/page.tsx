import { redirect } from "next/navigation";

interface VerifyIdPageProps {
  params: Promise<{ id: string }>;
}

export default async function VerifyIdPage({ params }: VerifyIdPageProps) {
  const resolvedParams = await params;
  const id = resolvedParams.id;
  if (id) {
    redirect(`/verify?query=${encodeURIComponent(id.trim())}`);
  }
  redirect("/verify");
}
