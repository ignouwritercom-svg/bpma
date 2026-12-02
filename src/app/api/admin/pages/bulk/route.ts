import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserSession } from "@/lib/auth";
import { db } from "@/lib/db";

function generateSlug(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const items = Array.isArray(body) ? body : [body];

    const results = [];
    for (const item of items) {
      if (!item.title || !item.content) {
        continue;
      }

      let slug = item.slug;
      if (!slug) {
        slug = generateSlug(item.title);
      }
      slug = slug.toLowerCase().trim();

      // Clean leading slash
      while (slug.startsWith("/")) {
        slug = slug.substring(1);
      }

      const upserted = await db.page.upsert({
        where: { slug },
        update: {
          title: item.title,
          content: item.content,
          category: item.category || "General",
          seoTitle: item.seoTitle || item.title.slice(0, 60),
          seoDescription: item.seoDescription || (item.content ? item.content.slice(0, 160) : ""),
          featuredImageUrl: item.featuredImageUrl !== undefined ? item.featuredImageUrl : undefined,
          canonicalUrl: item.canonicalUrl !== undefined ? item.canonicalUrl : undefined,
          robots: item.robots || "index, follow",
          isActive: item.status === "PUBLISHED" || item.isActive === true || item.isActive === "true" || item.isActive === 1,
          structuredData: item.structuredData !== undefined ? (item.structuredData || null) : undefined,
        },
        create: {
          title: item.title,
          slug,
          content: item.content,
          category: item.category || "General",
          seoTitle: item.seoTitle || item.title.slice(0, 60),
          seoDescription: item.seoDescription || (item.content ? item.content.slice(0, 160) : ""),
          featuredImageUrl: item.featuredImageUrl || null,
          canonicalUrl: item.canonicalUrl || null,
          robots: item.robots || "index, follow",
          isActive: item.status === "PUBLISHED" || item.isActive === true || item.isActive === "true" || item.isActive === 1,
          structuredData: item.structuredData || null,
        }
      });
      results.push(upserted);
    }

    return NextResponse.json({ success: true, count: results.length, data: results });
  } catch (error: any) {
    console.error("Page bulk creation failed:", error);
    return NextResponse.json({ error: error.message || "Failed to create pages" }, { status: 500 });
  }
}
