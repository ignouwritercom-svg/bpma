import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import { 
  Calendar, 
  User, 
  ArrowLeft, 
  Tag, 
  Share2, 
  Clock,
  BookOpen
} from "lucide-react";
import { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const blog = await db.blog.findUnique({
      where: { slug }
    });

    if (!blog || blog.status !== "PUBLISHED") {
      return {
        title: "Blog Post Not Found | BPMA India"
      };
    }

    const title = blog.seoTitle || `${blog.title} | BPMA Blog`;
    const description = blog.seoDescription || blog.excerpt || "";

    const meta: Metadata = {
      title,
      description,
      robots: blog.robots || "index, follow",
    };

    if (blog.canonicalUrl) {
      meta.alternates = {
        canonical: blog.canonicalUrl
      };
    } else {
      meta.alternates = {
        canonical: `https://bpma.org.in/blog/${slug}`
      };
    }

    const ogImage = blog.ogImage || blog.featuredImageUrl;
    if (ogImage) {
      meta.openGraph = {
        images: [{ url: ogImage }]
      };
    }

    return meta;
  } catch (err) {
    return {
      title: "Blog Post | BPMA India"
    };
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  
  let blog = null;
  try {
    blog = await db.blog.findUnique({
      where: { slug }
    });
  } catch (err) {
    console.error("Error fetching blog post:", err);
  }

  // Not found or draft bypass
  if (!blog || blog.status !== "PUBLISHED") {
    notFound();
  }

  // Estimate read time
  const wordCount = blog.content.split(/\s+/).length;
  const readTime = Math.max(1, Math.round(wordCount / 200));

  // Parse structured data safely
  let jsonLd = null;
  if (blog.structuredData) {
    try {
      const cleanJson = blog.structuredData.replace(/<script\b[^>]*>|<\/script>/gi, "").trim();
      jsonLd = JSON.parse(cleanJson);
    } catch (e) {
      console.warn("Failed to parse blog JSON-LD schema:", e);
    }
  }

  // Fallback structured data if none provided
  if (!jsonLd) {
    jsonLd = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "headline": blog.title,
      "description": blog.excerpt || blog.title,
      "datePublished": blog.createdAt,
      "dateModified": blog.updatedAt || blog.createdAt,
      "author": {
        "@type": "Organization",
        "name": "Bhartiye Physiotherapy Medical Association",
        "url": "https://bpma.org.in"
      }
    };
  }

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      {/* Dynamic Schema Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full text-left flex-1 flex flex-col gap-6">
        
        {/* Back Link */}
        <Link 
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1A3A8F] transition-colors w-fit border border-slate-200 px-3 py-1.5 rounded-lg bg-white shadow-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Blogs
        </Link>

        {/* Article Metadata Header */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {blog.category && (
              <span className="bg-[#0F2B5C] text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
                {blog.category}
              </span>
            )}
            <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
              <Clock className="w-3 h-3 text-slate-400" />
              {readTime} Min Read
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black font-sora text-slate-800 tracking-tight leading-tight">
            {blog.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 py-3 border-y border-slate-200 text-xs font-bold text-slate-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Published: {new Date(blog.createdAt).toLocaleDateString("en-IN", {
                year: "numeric",
                month: "long",
                day: "numeric"
              })}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <User className="w-4 h-4 text-slate-400" />
              <span>By BPMA Central Council</span>
            </div>
          </div>
        </div>

        {/* Featured Image */}
        {blog.featuredImageUrl && (
          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md aspect-video max-h-[450px] w-full bg-slate-100">
            <img 
              src={blog.featuredImageUrl} 
              alt={blog.title}
              className="object-cover w-full h-full"
            />
          </div>
        )}

        {/* Article Content */}
        <article className="prose max-w-none text-slate-700 leading-relaxed text-sm md:text-base font-medium space-y-6 pt-4">
          {blog.excerpt && (
            <p className="text-base sm:text-lg font-bold text-slate-800 border-l-4 border-[#1A3A8F] pl-4 italic bg-blue-50/20 py-2 rounded-r-lg">
              {blog.excerpt}
            </p>
          )}
          
          <div 
            className="whitespace-pre-wrap break-words"
            dangerouslySetInnerHTML={{
              __html: formatContent(blog.content)
            }}
          />
        </article>

        {/* Footer Tags & Share */}
        {blog.tags && (
          <div className="flex flex-wrap gap-2 pt-6 border-t border-slate-200 mt-8">
            {blog.tags.split(",").map((t: string) => (
              <span key={t} className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md border border-teal-150">
                <Tag className="w-3.5 h-3.5" />
                {t.trim()}
              </span>
            ))}
          </div>
        )}

      </main>
    </div>
  );
}

// Simple parser to make text content readable without full markdown parser dependency
function formatContent(content: string): string {
  if (!content) return "";
  
  // Escape HTML tags slightly to protect, but allow basic block structures if pasted directly
  let html = content;
  
  // Parse paragraphs (double newlines)
  html = html.split(/\n\n+/).map(p => {
    // Check if it's a heading
    if (p.startsWith("### ")) {
      return `<h4 class="text-base font-black text-slate-800 font-sora mt-6 mb-2 uppercase">${p.replace("### ", "")}</h4>`;
    }
    if (p.startsWith("## ")) {
      return `<h3 class="text-lg font-black text-[#0F2B5C] font-sora mt-8 mb-3 uppercase tracking-tight">${p.replace("## ", "")}</h3>`;
    }
    if (p.startsWith("# ")) {
      return `<h2 class="text-xl font-black text-[#0F2B5C] font-sora mt-10 mb-4 uppercase tracking-tight">${p.replace("# ", "")}</h2>`;
    }
    
    // Check if it is a list
    if (p.startsWith("* ") || p.startsWith("- ")) {
      const items = p.split(/\n[*|-]\s+/).map(item => {
        // Strip out leading bullet character
        const clean = item.replace(/^[*|-]\s+/, "");
        return `<li class="ml-4 list-disc pl-1 mb-1 font-semibold text-slate-600">${clean}</li>`;
      }).join("");
      return `<ul class="my-4 space-y-1">${items}</ul>`;
    }

    return `<p class="mb-4 font-semibold text-slate-600 leading-relaxed">${p}</p>`;
  }).join("");

  // Parse inline bold (**text**)
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-extrabold text-slate-800">$1</strong>');
  
  // Parse inline links ([text](url))
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-[#1A3A8F] underline font-bold hover:text-navy transition-colors">$1</a>');

  return html;
}
