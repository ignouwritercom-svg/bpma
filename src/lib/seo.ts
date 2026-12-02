import { db } from "@/lib/db";
import { Metadata } from "next";

export async function generatePageMetadata(
  pageKey: string,
  defaults: { title: string; description: string; path?: string }
): Promise<Metadata> {
  let title = defaults.title;
  let description = defaults.description;
  let keywords = "";
  let canonicalUrl = defaults.path ? `https://bpma.org.in${defaults.path}` : undefined;

  try {
    const seo = await db.seoMeta.findUnique({
      where: { pageKey }
    });

    if (seo) {
      if (seo.title) title = seo.title;
      if (seo.description) description = seo.description;
      if (seo.keywords) keywords = seo.keywords;
      if (seo.canonicalUrl) canonicalUrl = seo.canonicalUrl;
    }
  } catch (err) {
    console.error(`Error loading SEO metadata for page ${pageKey}:`, err);
  }

  const metadata: Metadata = {
    title,
    description,
    keywords: keywords || undefined,
  };

  if (canonicalUrl) {
    metadata.alternates = {
      canonical: canonicalUrl,
    };
  }

  return metadata;
}
