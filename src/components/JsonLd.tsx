import { db } from "@/lib/db";

export default async function JsonLd({ pageKey }: { pageKey: string }) {
  try {
    const seo = await db.seoMeta.findUnique({
      where: { pageKey }
    });

    if (!seo || !seo.structuredData) return null;

    // Ensure the JSON is valid to prevent rendering broken HTML/script blocks
    try {
      JSON.parse(seo.structuredData);
    } catch (e) {
      console.error(`Invalid JSON-LD schema found in db for page ${pageKey}:`, e);
      return null;
    }

    return (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: seo.structuredData }}
      />
    );
  } catch (err) {
    console.error(`Failed to render JSON-LD for page ${pageKey}:`, err);
    return null;
  }
}
