import { db } from "@/lib/db";
import Link from "next/link";
import { 
  Calendar, 
  User, 
  ArrowRight, 
  Tag, 
  BookOpen, 
  Compass
} from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return {
    title: "Blogs & Professional Insights | BPMA India",
    description: "Read the latest clinical updates, research findings, and professional advice in physiotherapy from Bhartiye Physiotherapy Medical Association.",
    alternates: {
      canonical: "https://bpma.org.in/blog"
    }
  };
}

export default async function BlogListingPage() {
  let blogs: any[] = [];
  try {
    blogs = await db.blog.findMany();
  } catch (err) {
    console.error("Failed to query blogs:", err);
  }

  // Only show published articles
  const publishedBlogs = blogs.filter(b => b.status === "PUBLISHED");

  return (
    <div className="w-full bg-slate-50/35 flex flex-col font-dm-sans min-h-screen">
      
      {/* Header Banner */}
      <section className="bg-[#0F2B5C] py-16 md:py-20 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.3),rgba(15,43,92,0.8))]" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 flex flex-col gap-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold font-sora bg-white/10 text-amber-300 border border-white/10 w-fit mx-auto shadow-sm">
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            BPMA Clinical Knowledge Portal
          </span>
          <h1 className="text-3xl md:text-5xl font-black font-sora tracking-tight !text-white">Blogs & Clinical Insights</h1>
          <p className="text-xs md:text-sm text-slate-300 font-bold tracking-wide uppercase">फिजियोथेरेपी के क्षेत्र में नवीनतम शोध, अभ्यास और समाचार</p>
        </div>
      </section>

      {/* Main Listing Section */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full text-left">
        <div className="flex flex-col gap-8">
          <div className="border-b border-slate-200 pb-4 flex justify-between items-center">
            <h2 className="text-lg font-black font-sora text-[#0F2B5C] uppercase tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#1A3A8F] shrink-0" />
              Recent Articles
            </h2>
            <span className="text-xs font-bold text-slate-500 font-mono bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
              {publishedBlogs.length} Articles Published
            </span>
          </div>

          {publishedBlogs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs flex flex-col items-center gap-4">
              <span className="text-4xl">📰</span>
              <h3 className="text-base font-bold text-slate-700">No blog posts found</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                Our clinical experts and board members are working on bringing professional updates. Please check back later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {publishedBlogs.map((blog) => {
                const blogLink = `/blog/${blog.slug}`;
                return (
                  <article 
                    key={blog.id} 
                    className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col h-full"
                  >
                    {/* Featured Image */}
                    <div className="aspect-video w-full bg-slate-100 overflow-hidden relative border-b border-slate-150">
                      {blog.featuredImageUrl ? (
                        <img 
                          src={blog.featuredImageUrl} 
                          alt={blog.title}
                          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-[radial-gradient(ellipse_at_center,rgba(26,58,143,0.1),rgba(15,43,92,0.15))] flex items-center justify-center">
                          <span className="text-4xl text-slate-300">📰</span>
                        </div>
                      )}
                      
                      {blog.category && (
                        <span className="absolute top-3 left-3 bg-[#0F2B5C] text-white text-[8px] font-black uppercase tracking-wider px-2 py-1 rounded-md shadow-sm">
                          {blog.category}
                        </span>
                      )}
                    </div>

                    {/* Meta */}
                    <div className="p-6 flex flex-col gap-3 flex-1">
                      <div className="flex items-center gap-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {new Date(blog.createdAt).toLocaleDateString("en-IN", {
                            year: "numeric",
                            month: "short",
                            day: "numeric"
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          BPMA Council
                        </span>
                      </div>

                      <h3 className="text-sm font-black font-sora text-slate-800 leading-snug group-hover:text-[#1A3A8F] transition-colors line-clamp-2">
                        <Link href={blogLink} className="focus:outline-none">
                          {blog.title}
                        </Link>
                      </h3>

                      <p className="text-xs text-slate-500 leading-relaxed line-clamp-3 font-medium">
                        {blog.excerpt || "Click to read the complete article on Bhartiye Physiotherapy Medical Association portal."}
                      </p>

                      <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                        {blog.tags ? (
                          <div className="flex gap-1 overflow-hidden max-w-[70%]">
                            {blog.tags.split(",").slice(0, 2).map((t: string) => (
                              <span key={t} className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-150 shrink-0">
                                <Tag className="w-2.5 h-2.5" />
                                {t.trim()}
                              </span>
                            ))}
                          </div>
                        ) : <div />}
                        
                        <Link 
                          href={blogLink}
                          className="inline-flex items-center gap-1 text-[10px] font-black text-[#1A3A8F] uppercase tracking-wider hover:translate-x-0.5 transition-transform"
                        >
                          Read More
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
