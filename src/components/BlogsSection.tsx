"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  ArrowRight,
  Clock,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import BlogLikeButton from "@/components/BlogLikeButton";

interface BlogPost {
  id: number;
  slug: string;
  title: string;
  category: string;
  summary?: string;
  thumbnailUrl: string;
  readTime: string;
  authorName: string;
  publishedAt?: string;
  createdAt: string;
  likes: number;
  views: number;
}

export default function BlogsSection() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedMap, setLikedMap] = useState<Record<number, boolean>>({});
  const [likesCountMap, setLikesCountMap] = useState<Record<number, number>>({});

  useEffect(() => {
    fetch("/api/blogs?limit=3&status=PUBLISHED")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.blogs)) {
          setBlogs(data.blogs);
          const initialLikes: Record<number, number> = {};
          data.blogs.forEach((b: BlogPost) => {
            initialLikes[b.id] = b.likes || 0;
          });
          setLikesCountMap(initialLikes);
        }
      })
      .catch((err) => console.error("Error fetching homepage blogs:", err))
      .finally(() => setLoading(false));
  }, []);

  const handleLike = async (e: React.MouseEvent, blogId: number) => {
    e.preventDefault();
    e.stopPropagation();

    if (likedMap[blogId]) return;

    setLikedMap((prev) => ({ ...prev, [blogId]: true }));
    setLikesCountMap((prev) => ({ ...prev, [blogId]: (prev[blogId] || 0) + 1 }));

    try {
      await fetch(`/api/blogs/${blogId}/like`, { method: "POST" });
    } catch {
      // Revert if error
      setLikedMap((prev) => ({ ...prev, [blogId]: false }));
      setLikesCountMap((prev) => ({ ...prev, [blogId]: Math.max(0, (prev[blogId] || 1) - 1) }));
    }
  };

  const handleShare = (e: React.MouseEvent, blog: BlogPost) => {
    e.preventDefault();
    e.stopPropagation();

    const shareUrl = `${window.location.origin}/blogs/${blog.slug}`;
    if (navigator.share) {
      navigator.share({
        title: blog.title,
        text: blog.summary || blog.title,
        url: shareUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      alert("Article link copied to clipboard!");
    }
  };

  return (
    <section id="blogs" className="py-24 scroll-mt-20 relative overflow-hidden bg-[#0A0A0D]">
      {/* Background ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-amber-500/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-400/10 text-amber-400 border border-amber-400/25 shadow-[0_0_15px_rgba(245,158,11,0.15)]">
            <FileText className="w-3.5 h-3.5" />
            <span>Solar Knowledge Hub</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
            Engineering Insights &amp;{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500">
              Maintenance Guides
            </span>
          </h2>

          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            Learn how proper cleaning chemistry, robotics, and thermal radiometry protect your long-term solar investment.
          </p>
        </div>

        {/* Dynamic Blog Cards Grid (Styled exactly after user reference Image 3) */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-3xl border border-white/[0.08] bg-[#121216]/90 p-5 space-y-4 animate-pulse"
              >
                <div className="w-full h-52 bg-slate-800 rounded-2xl" />
                <div className="h-4 w-28 bg-slate-800 rounded-full" />
                <div className="h-6 w-3/4 bg-slate-800 rounded-lg" />
                <div className="h-12 w-full bg-slate-800 rounded-lg" />
              </div>
            ))}
          </div>
        ) : blogs.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            Articles are being updated by our engineering desk. Check back shortly.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {blogs.map((b) => (
              <article
                key={b.id}
                className="group relative rounded-[28px] border border-white/[0.08] bg-[#0e0e13] hover:border-amber-400/40 transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-2xl hover:shadow-[0_12px_40px_rgba(255,75,75,0.15)]"
              >
                {/* 1. Article Image Card with Category Badge (Image 3 Reference) */}
                <div className="p-3 pb-0">
                  <div className="relative w-full h-52 sm:h-56 rounded-2xl overflow-hidden bg-slate-950 border border-white/[0.05]">
                    <img
                      src={b.thumbnailUrl || "/images/hero/01-soft-water.jpg"}
                      alt={b.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />

                    {/* Gradient Overlay for Tag Legibility */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                    {/* Category Pill Top Left (Image 3 Reference) */}
                    <div className="absolute top-3 left-3 z-10">
                      <span className="px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-black/85 text-white border border-white/15 backdrop-blur-md shadow-lg">
                        {b.category}
                      </span>
                    </div>

                    {/* Meta Bar Bottom: Read Time & Author (Image 3 Reference) */}
                    <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between text-[11px] text-zinc-300">
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-xs font-medium">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{b.readTime}</span>
                      </span>

                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-xs font-medium">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{b.authorName || "SolarShineX"}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Article Text & Summary (Image 3 Reference) */}
                <div className="px-5 pt-4 pb-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <Link href={`/blogs/${b.slug}`}>
                      <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-amber-400 transition-colors leading-snug line-clamp-2 cursor-pointer">
                        {b.title}
                      </h3>
                    </Link>

                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-2">
                      {b.summary}
                    </p>
                  </div>

                  {/* 3. Action Row: Common Signature Theme Read Article Button & Like Button */}
                  <div className="pt-4 mt-2 border-t border-white/[0.06] flex items-center justify-between gap-2.5">
                    <Link
                      href={`/blogs/${b.slug}`}
                      className="btn-luxury-primary flex-1 py-3 px-5 text-xs tracking-wider"
                    >
                      <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Read Article</span>
                      <ArrowRight className="w-3.5 h-3.5 text-amber-400 ml-0.5 shrink-0" />
                    </Link>

                    {/* Interactive Like Button with Like/Unlike & Instagram/YouTube Burst Animation */}
                    <BlogLikeButton
                      blogId={b.id}
                      initialLikes={b.likes}
                      variant="card"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Bottom CTA to View All Articles */}
        <div className="text-center mt-12">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-900 border border-amber-400/40 text-amber-300 hover:text-white hover:bg-slate-800 hover:border-amber-400 text-xs sm:text-sm font-bold transition shadow-[0_0_25px_rgba(245,158,11,0.15)] active:scale-95"
          >
            <span>Explore All Solar Engineering Articles</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
