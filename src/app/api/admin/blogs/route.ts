import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

/** Extract plain text from content for SEO description fallbacks */
function extractPlainText(content: string): string {
  if (!content) return "";
  if (!content.trim().startsWith("{")) return content;
  try {
    const doc = JSON.parse(content);
    const extract = (nodes: any[]): string => {
      if (!Array.isArray(nodes)) return "";
      return nodes
        .map((node) => {
          if (node.type === "text") return node.text || "";
          if (Array.isArray(node.content)) return extract(node.content);
          return "";
        })
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    };
    if (doc?.content) return extract(doc.content);
    return "";
  } catch {
    return content;
  }
}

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

export async function GET(req: NextRequest) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const blogs = await db.blog.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(blogs);
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      title,
      excerpt,
      content,
      featuredImageUrl,
      category,
      tags,
      seoTitle,
      seoDescription,
      ogImage,
      canonicalUrl,
      structuredData,
      robots,
      status,
    } = body;

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 });
    }

    const baseSlug = generateSlug(title);
    let slug = baseSlug;
    let count = 1;

    while (await db.blog.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    // Build a clean seoDescription
    const plainText = extractPlainText(content);
    const resolvedSeoDesc = seoDescription?.trim()
      ? seoDescription.slice(0, 160)
      : excerpt?.trim()
      ? excerpt.slice(0, 160)
      : plainText.slice(0, 160);

    const blog = await db.blog.create({
      data: {
        title,
        slug,
        content,
        excerpt: excerpt || null,
        featuredImageUrl: featuredImageUrl || null,
        category: category || "General",
        tags: tags || "",
        seoTitle: seoTitle?.trim() ? seoTitle.slice(0, 60) : title.slice(0, 60),
        seoDescription: resolvedSeoDesc,
        ogImage: ogImage || featuredImageUrl || null,
        canonicalUrl: canonicalUrl || null,
        structuredData: structuredData || null,
        robots: robots || "index, follow",
        status: status || "DRAFT",
        authorId: session.userId,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      },
    });

    revalidatePath(`/blog/${blog.slug}`);
    revalidatePath("/blog");

    return NextResponse.json(blog);
  } catch (error: any) {
    console.error("Blog creation failed:", error);
    return NextResponse.json({ error: error.message || "Failed to create blog post" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      id,
      title,
      excerpt,
      content,
      featuredImageUrl,
      category,
      tags,
      seoTitle,
      seoDescription,
      ogImage,
      canonicalUrl,
      structuredData,
      robots,
      status,
    } = body;

    const existing = await db.blog.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }

    let slug = existing.slug;
    if (title && title !== existing.title) {
      const baseSlug = generateSlug(title);
      slug = baseSlug;
      let count = 1;
      while (await db.blog.findUnique({ where: { slug, NOT: { id } } })) {
        slug = `${baseSlug}-${count}`;
        count++;
      }
    }

    const resolvedContent = content || existing.content;
    const resolvedExcerpt = excerpt !== undefined ? excerpt : existing.excerpt;
    const plainText = extractPlainText(resolvedContent);

    const resolvedSeoDesc = seoDescription?.trim()
      ? seoDescription.slice(0, 160)
      : existing.seoDescription?.trim()
      ? existing.seoDescription
      : resolvedExcerpt?.trim()
      ? (resolvedExcerpt as string).slice(0, 160)
      : plainText.slice(0, 160);

    const newStatus = status || existing.status;
    const wasPublished = existing.status !== "PUBLISHED" && newStatus === "PUBLISHED";

    const updated = await db.blog.update({
      where: { id },
      data: {
        title: title || existing.title,
        slug,
        content: resolvedContent,
        excerpt: resolvedExcerpt,
        featuredImageUrl: featuredImageUrl !== undefined ? featuredImageUrl || null : existing.featuredImageUrl,
        category: category || existing.category,
        tags: tags !== undefined ? tags : existing.tags,
        seoTitle: seoTitle?.trim() ? seoTitle.slice(0, 60) : existing.seoTitle,
        seoDescription: resolvedSeoDesc,
        ogImage: ogImage !== undefined ? ogImage || null : existing.ogImage,
        canonicalUrl: canonicalUrl !== undefined ? canonicalUrl || null : existing.canonicalUrl,
        structuredData: structuredData !== undefined ? structuredData || null : existing.structuredData,
        robots: robots || existing.robots || "index, follow",
        status: newStatus,
        publishedAt: wasPublished ? new Date() : existing.publishedAt,
      },
    });

    revalidatePath(`/blog/${existing.slug}`);
    revalidatePath(`/blog/${updated.slug}`);
    revalidatePath("/blog");

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Blog update failed:", error);
    return NextResponse.json({ error: error.message || "Failed to update blog post" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentUserSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await req.json();
    await db.blog.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
