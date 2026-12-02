import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { 
  Calendar, 
  Clock,
  Compass,
  FileText
} from "lucide-react";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  
  // Protect static routing folders that should never be intercepted
  const reservedSlugs = [
    "about", "contact", "dashboard", "digilocker", "favicon.ico", 
    "login", "news", "partner", "pre-registration-bills", 
    "register", "verify", "blog", "api", "admin"
  ];
  if (reservedSlugs.includes(slug.toLowerCase())) {
    return {};
  }

  try {
    let page = await db.page.findUnique({
      where: { slug }
    });

    if (!page) {
      try {
        const { mockDb } = require("@/lib/db");
        page = await mockDb.page.findUnique({
          where: { slug }
        });
      } catch (mockErr) {
        console.error("Metadata mock page fallback error:", mockErr);
      }
    }

    if (!page || !page.isActive) {
      return {
        title: "Page Not Found | BPMA India"
      };
    }

    const title = page.seoTitle || `${page.title} | BPMA India`;
    const description = page.seoDescription || "";

    const meta: Metadata = {
      title,
      description,
      robots: page.robots || "index, follow",
    };

    if (page.canonicalUrl) {
      meta.alternates = {
        canonical: page.canonicalUrl
      };
    } else {
      meta.alternates = {
        canonical: `https://bpma.org.in/${slug}`
      };
    }

    const ogImage = page.ogImage || page.featuredImageUrl;
    if (ogImage) {
      meta.openGraph = {
        images: [{ url: ogImage }]
      };
    }

    return meta;
  } catch (err) {
    return {
      title: "Page | BPMA India"
    };
  }
}

export default async function CustomDynamicPage({ params }: Props) {
  const { slug } = await params;
  
  // Protect static routing folders
  const reservedSlugs = [
    "about", "contact", "dashboard", "digilocker", "favicon.ico", 
    "login", "news", "partner", "pre-registration-bills", 
    "register", "verify", "blog", "api", "admin"
  ];
  if (reservedSlugs.includes(slug.toLowerCase())) {
    notFound();
  }

  let page = null;
  try {
    page = await db.page.findUnique({
      where: { slug }
    });
  } catch (err) {
    console.error("Error fetching dynamic page:", err);
  }

  if (!page) {
    try {
      const { mockDb } = require("@/lib/db");
      page = await mockDb.page.findUnique({
        where: { slug }
      });
    } catch (mockErr) {
      console.error("Error fetching mock page fallback:", mockErr);
    }
  }

  if (!page || !page.isActive) {
    notFound();
  }

  // Parse structured data safely
  let jsonLd = null;
  if (page.structuredData) {
    try {
      const cleanJson = page.structuredData.replace(/<script\b[^>]*>|<\/script>/gi, "").trim();
      jsonLd = JSON.parse(cleanJson);
    } catch (e) {
      console.warn("Failed to parse page JSON-LD schema:", e);
    }
  }

  // Fallback structured data if none provided
  if (!jsonLd) {
    jsonLd = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": page.title,
      "description": page.seoDescription || page.title,
      "url": `https://bpma.org.in/${slug}`,
      "publisher": {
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

      {/* Page Header */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold font-sora bg-white/10 text-amber-300 border border-white/10 w-fit mx-auto shadow-sm">
            <FileText className="w-3.5 h-3.5 text-amber-300" />
            {page.category || "General Information"}
          </span>
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">
            {page.title}
          </h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase">
            Bhartiye Physiotherapy Medical Association National Membership Portal
          </p>
        </div>
      </section>

      {/* Banner image if configured */}
      {page.featuredImageUrl && (
        <div className="w-full bg-slate-100 border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="rounded-2xl overflow-hidden shadow-md aspect-[21/9] max-h-[350px] w-full">
              <img 
                src={page.featuredImageUrl} 
                alt={page.title}
                className="object-cover w-full h-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Page Body Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full text-left flex-1 animate-fade-in">
        <article className="max-w-none text-slate-700 leading-relaxed text-sm md:text-base font-medium space-y-6">
          <div 
            className="break-words font-dm-sans space-y-6"
            dangerouslySetInnerHTML={{
              __html: formatContent(page.content)
            }}
          />
        </article>
      </main>

    </div>
  );
}

// Custom high-fidelity state-machine markdown parser
function formatContent(content: string): string {
  if (!content) return "";
  
  // Normalize line endings and remove Microsoft Word control characters
  let clean = content
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F-\u009F]/g, "");

  const lines = clean.split("\n");
  const html: string[] = [];
  
  let currentBlockType: "paragraph" | "list-bullet" | "list-number" | "blockquote" | "table" | null = null;
  let currentBlockLines: string[] = [];

  const flushBlock = () => {
    if (currentBlockLines.length === 0) return;

    if (currentBlockType === "paragraph") {
      const text = currentBlockLines.join(" ").trim();
      if (text) {
        html.push(`<p class="mb-4 text-slate-600 leading-relaxed font-semibold text-justify md:text-left">${formatInline(text)}</p>`);
      }
    } else if (currentBlockType === "list-bullet") {
      const items = currentBlockLines.map(line => {
        const cleanLine = line.trim().replace(/^[-*]\s+/, "");
        return `<li class="relative pl-6 py-0.5 text-slate-600 leading-relaxed font-semibold">
          <span class="absolute left-1.5 top-[10px] w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
          ${formatInline(cleanLine)}
        </li>`;
      }).join("");
      html.push(`<ul class="my-4 space-y-1.5 pl-2">${items}</ul>`);
    } else if (currentBlockType === "list-number") {
      const items = currentBlockLines.map(line => {
        const match = line.trim().match(/^(\d+)\.\s+(.*)/);
        const num = match ? match[1] : "1";
        const content = match ? match[2] : line.trim();
        return `<li class="relative pl-8 py-0.5 text-slate-600 leading-relaxed font-semibold">
          <span class="absolute left-1.5 top-0.5 font-sora font-black text-[10px] text-[#0F2B5C] bg-[#D4AF37]/20 rounded-full w-4 h-4 flex items-center justify-center">${num}</span>
          ${formatInline(content)}
        </li>`;
      }).join("");
      html.push(`<ol class="my-4 space-y-1.5 pl-2">${items}</ol>`);
    } else if (currentBlockType === "blockquote") {
      const text = currentBlockLines.join("\n").trim();
      const parsedInner = formatInline(text);
      const paragraphs = parsedInner.split("\n").map(l => `<p class="mb-1.5 last:mb-0">${l}</p>`).join("");
      html.push(`
        <div class="my-6 p-5 bg-gradient-to-br from-amber-50/70 to-orange-50/40 border-l-4 border-amber-500 rounded-r-xl shadow-xs">
          <div class="flex gap-3">
            <svg class="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div class="text-slate-700 text-xs md:text-sm font-semibold leading-relaxed">
              ${paragraphs}
            </div>
          </div>
        </div>
      `);
    } else if (currentBlockType === "table") {
      const rows = currentBlockLines.map(r => r.trim());
      if (rows.length >= 2) {
        let tableHtml = `<div class="overflow-x-auto my-6 rounded-xl border border-slate-200 shadow-xs"><table class="min-w-full divide-y divide-slate-200 text-xs md:text-sm">`;
        
        let headerRow = rows[0];
        let separatorRow = rows[1];
        let dataRows = rows.slice(2);
        
        const isTable = separatorRow.includes("-");
        if (isTable) {
          const headers = headerRow.split("|").slice(1, -1).map(h => h.trim());
          tableHtml += `<thead class="bg-[#0F2B5C] text-white"><tr>`;
          headers.forEach(h => {
            tableHtml += `<th scope="col" class="px-4 py-3 text-left text-xs font-black font-sora uppercase tracking-wider">${formatInline(h)}</th>`;
          });
          tableHtml += `</tr></thead><tbody class="divide-y divide-slate-100 bg-white font-semibold text-slate-600">`;
          
          dataRows.forEach((row, idx) => {
            if (!row.startsWith("|")) return;
            const cells = row.split("|").slice(1, -1).map(c => c.trim());
            const rowBg = idx % 2 === 0 ? "bg-white" : "bg-slate-50/30";
            tableHtml += `<tr class="${rowBg} hover:bg-slate-50 transition-colors">`;
            cells.forEach(c => {
              tableHtml += `<td class="px-4 py-3 whitespace-pre-wrap leading-relaxed">${formatInline(c)}</td>`;
            });
            tableHtml += `</tr>`;
          });
          
          tableHtml += `</tbody></table></div>`;
          html.push(tableHtml);
        } else {
          rows.forEach(r => {
            html.push(`<p class="mb-4 text-slate-600 leading-relaxed font-semibold text-justify md:text-left">${formatInline(r)}</p>`);
          });
        }
      }
    }

    currentBlockLines = [];
    currentBlockType = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Empty Line
    if (trimmed === "") {
      flushBlock();
      continue;
    }

    // 2. Horizontal Rule
    if (trimmed === "---") {
      flushBlock();
      html.push(`<hr class="my-8 border-t border-slate-200/80" />`);
      continue;
    }

    // 3. Headings
    if (trimmed.startsWith("# ")) {
      flushBlock();
      html.push(`<h2 class="text-xl md:text-2xl font-black text-[#0F2B5C] font-sora mt-10 mb-4 border-l-4 border-[#D4AF37] pl-4 uppercase tracking-tight">${formatInline(trimmed.substring(2))}</h2>`);
      continue;
    }
    if (trimmed.startsWith("## ")) {
      flushBlock();
      html.push(`<h3 class="text-lg md:text-xl font-black text-[#0F2B5C] font-sora mt-8 mb-3 border-l-3 border-[#D4AF37] pl-3 uppercase tracking-tight">${formatInline(trimmed.substring(3))}</h3>`);
      continue;
    }
    if (trimmed.startsWith("### ")) {
      flushBlock();
      html.push(`<h4 class="text-base font-black text-slate-800 font-sora mt-6 mb-2 uppercase">${formatInline(trimmed.substring(4))}</h4>`);
      continue;
    }

    // 4. Blockquotes
    if (trimmed.startsWith(">")) {
      const cleanLine = trimmed.substring(1).trim();
      if (currentBlockType !== "blockquote") {
        flushBlock();
        currentBlockType = "blockquote";
      }
      currentBlockLines.push(cleanLine);
      continue;
    }

    // 5. Tables
    if (trimmed.startsWith("|")) {
      if (currentBlockType !== "table") {
        flushBlock();
        currentBlockType = "table";
      }
      currentBlockLines.push(trimmed);
      continue;
    }

    // 6. Bullet Lists
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      if (currentBlockType !== "list-bullet") {
        flushBlock();
        currentBlockType = "list-bullet";
      }
      currentBlockLines.push(trimmed);
      continue;
    }

    // 7. Numbered Lists
    if (/^\d+\.\s+/.test(trimmed)) {
      if (currentBlockType !== "list-number") {
        flushBlock();
        currentBlockType = "list-number";
      }
      currentBlockLines.push(trimmed);
      continue;
    }

    // 8. Normal line
    if (currentBlockType === null) {
      currentBlockType = "paragraph";
    }
    
    if (currentBlockType === "list-bullet" || currentBlockType === "list-number" || currentBlockType === "table" || currentBlockType === "blockquote") {
      if (currentBlockType === "blockquote") {
        currentBlockLines.push(trimmed);
      } else {
        flushBlock();
        currentBlockType = "paragraph";
        currentBlockLines.push(trimmed);
      }
    } else {
      currentBlockLines.push(trimmed);
    }
  }

  flushBlock();

  return html.join("\n");
}

function formatInline(text: string): string {
  let formatted = text;
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="font-extrabold text-slate-800">$1</strong>');
  formatted = formatted.replace(/\*(.*?)\*/g, '<em class="italic text-slate-700">$1</em>');
  formatted = formatted.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-[#1A3A8F] hover:text-navy underline font-extrabold transition-colors">$1</a>');
  return formatted;
}
