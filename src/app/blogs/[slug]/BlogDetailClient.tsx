"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronRight,
  BookOpen,
  Sparkles,
  Phone,
  ArrowRight,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import BlogLikeButton from "@/components/BlogLikeButton";
import { SITE_CONTACT } from "@/lib/siteConfig";
import { Reveal, ScrollProgressBeam } from "@/components/Reveal";

interface BlogPost {
  id: number;
  slug: string;
  title: string;
  category: string;
  seoTitle?: string;
  seoDescription?: string;
  tags?: string;
  thumbnailUrl: string;
  content: string;
  summary?: string;
  readTime: string;
  authorName: string;
  authorRole?: string;
  views: number;
  likes: number;
  publishedAt?: string;
  createdAt: string;
}

interface RelatedPost {
  id: number;
  slug: string;
  title: string;
  thumbnailUrl: string;
  category: string;
  summary?: string;
  readTime: string;
  authorName?: string;
  likes?: number;
  publishedAt?: string;
  createdAt: string;
}

export default function BlogDetailClient({ slug }: { slug: string }) {
  const [blog, setBlog] = useState<BlogPost | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<RelatedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [copied, setCopied] = useState(false);

  // Auth and Modals State for standard Navbar
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    phone: string;
    name: string;
    role: string;
    email?: string | null;
    address?: string;
  } | null>(null);

  useEffect(() => {
    // 1. Instant client-side hydration
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) {
          setCurrentUser(parsed);
        }
      }
    } catch (e) {}

    // 2. Server revalidation
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
          } catch (e) {}
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
  };

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/blogs/${slug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.blog) {
          setBlog(data.blog);
          setLikesCount(data.blog.likes || 0);
          setRelatedPosts(data.relatedPosts || []);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setBlog(null);
        }
      })
      .catch((err) => console.error("Error fetching blog post:", err))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleLike = async () => {
    if (!blog || liked) return;
    setLiked(true);
    setLikesCount((prev) => prev + 1);

    try {
      await fetch(`/api/blogs/${blog.id}/like`, { method: "POST" });
    } catch {
      setLiked(false);
      setLikesCount((prev) => Math.max(0, prev - 1));
    }
  };

  const handleShare = () => {
    if (!blog) return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: blog.title,
        text: blog.summary || blog.title,
        url: shareUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08080A] flex flex-col items-center justify-center p-6 space-y-4">
        <div className="w-10 h-10 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        <p className="text-xs text-slate-400">Loading Solar Engineering Publication...</p>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-[#08080A] flex flex-col items-center justify-center p-6 space-y-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
          <BookOpen className="w-6 h-6 text-slate-400" />
        </div>
        <h1 className="text-xl font-bold text-white">Article Not Found</h1>
        <p className="text-xs text-slate-400 max-w-sm">
          The requested solar engineering guide does not exist or has been moved to our archives.
        </p>
        <Link
          href="/blogs"
          className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs transition hover:bg-amber-300"
        >
          Return to Blog Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#08080A] text-slate-100 flex flex-col justify-between selection:bg-amber-400 selection:text-black relative">
      <ScrollProgressBeam />

      {/* 1. Full-Featured Main Navbar with All Options */}
      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* 2. Main Content Container (Widened to max-w-7xl for expansive premium layout) */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12 sm:space-y-16 w-full overflow-x-clip">
        {/* Article Reader Wrapper (max-w-5xl for spacious reading & cinematic hero image) */}
        <div className="max-w-5xl mx-auto w-full space-y-8 sm:space-y-10">
          {/* Breadcrumb Navigation */}
          <Reveal variant="up">
          <nav className="flex items-center gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-amber-400 transition">
              Home
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-600" />
            <Link href="/blogs" className="hover:text-amber-400 transition">
              Blogs
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-600" />
            <span className="text-amber-400 font-medium truncate max-w-[200px] sm:max-w-xs">
              {blog.category}
            </span>
          </nav>

          {/* Master Headline Block (Centered matching Image 5 Reference) */}
          <div className="text-center max-w-4xl mx-auto space-y-5">
            <div className="inline-block">
              <span className="px-4 py-1.5 rounded-full text-xs font-black tracking-wider uppercase bg-black/80 text-amber-300 border border-amber-400/30 backdrop-blur-md shadow-md">
                {blog.category}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-[1.2]">
              {blog.title}
            </h1>

            {/* Meta Row: Publication Date & Heart Like Button in One Clean Line */}
            <div className="flex items-center justify-center gap-3 pt-2 text-xs">
              <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-900/90 border border-white/10 text-xs text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                <span>
                  {blog.publishedAt || blog.createdAt
                    ? new Date(blog.publishedAt || blog.createdAt).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "Published"}
                </span>
              </span>

              <BlogLikeButton
                blogId={blog.id}
                initialLikes={blog.likes || 0}
                variant="detail"
              />
            </div>
          </div>
          </Reveal>

          {/* Featured Hero Banner Image (Image 5 Reference) */}
          {blog.thumbnailUrl && (
            <Reveal variant="scale" delay={90}>
            <div className="relative w-full h-[320px] sm:h-[480px] md:h-[540px] rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-slate-950">
              <img
                src={blog.thumbnailUrl}
                alt={blog.title}
                className="w-full h-full object-cover animate-ssx-kenburns"
              />
            </div>
            </Reveal>
          )}

          {/* 3. Blog Body Article Content (Image 4 Reference) */}
          <Reveal variant="up" delay={120}>
          <article
            className="prose prose-invert max-w-none text-slate-200 text-sm sm:text-base md:text-[17px] leading-relaxed space-y-6 pt-4
            [&>h2]:text-2xl sm:[&>h2]:text-3xl [&>h2]:font-black [&>h2]:text-white [&>h2]:tracking-tight [&>h2]:pt-8 [&>h2]:pb-2 [&>h2]:border-b [&>h2]:border-white/[0.08]
            [&>h3]:text-lg sm:[&>h3]:text-xl [&>h3]:font-bold [&>h3]:text-white [&>h3]:pt-6 [&>h3]:pb-1
            [&>p]:text-slate-300 [&>p]:leading-relaxed [&>p]:text-sm sm:[&>p]:text-base md:[&>p]:text-[17px]
            [&>ul]:list-none [&>ul]:space-y-3 [&>ul]:my-4 [&>ul>li]:relative [&>ul>li]:pl-6 [&>ul>li]:text-slate-300 [&>ul>li::before]:content-['•'] [&>ul>li::before]:absolute [&>ul>li::before]:left-1 [&>ul>li::before]:text-rose-500 [&>ul>li::before]:font-black [&>ul>li::before]:text-lg
            [&>ol]:space-y-3 [&>ol]:my-4 [&>ol]:list-decimal [&>ol]:pl-6 [&>ol>li]:text-slate-300 [&>ol>li::marker]:text-white [&>ol>li::marker]:font-bold
            [&>blockquote]:p-6 [&>blockquote]:rounded-2xl [&>blockquote]:bg-amber-400/10 [&>blockquote]:border-l-4 [&>blockquote]:border-amber-400 [&>blockquote]:italic [&>blockquote]:text-amber-200 [&>blockquote]:my-6
            [&>code]:px-1.5 [&>code]:py-0.5 [&>code]:rounded [&>code]:bg-slate-900 [&>code]:text-amber-400 [&>code]:font-mono [&>code]:text-xs
            [&>img]:rounded-3xl [&>img]:border [&>img]:border-white/10 [&>img]:shadow-2xl [&>img]:my-8 [&>img]:w-full [&>img]:object-cover"
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />
          </Reveal>

          {/* 4. Action Banner / CTA Box (Booking Cleaning & Call Options Only) */}
          <Reveal variant="scale">
          <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-[#1c1809] to-[#0d0d12] border border-amber-500/30 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6 shadow-[0_0_40px_rgba(245,158,11,0.1)] ssx-sheen">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40">
                <Sparkles className="w-3 h-3" />
                <span>Stop Unrecovered Soiling Loss</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white">
                Restore Your Plant's 100% Generation Today
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Book a certified TDS &lt; 30 PPM pure water demineralized wash or an aerial thermal hotspot scan with SolarShineX.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
              {/* BOOK CLEANING BUTTON */}
              <button
                type="button"
                onClick={() => setBookingOpen(true)}
                className="btn-luxury-primary w-full sm:w-auto px-6 py-3.5 text-xs tracking-wider"
              >
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Book Cleaning</span>
              </button>

              {/* CALL BUTTON */}
              <a
                href={SITE_CONTACT.phoneTelHref}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(245,158,11,0.35)] transition active:scale-95"
              >
                <Phone className="w-4 h-4 text-slate-950" />
                <span>Call: {SITE_CONTACT.phoneSpaced}</span>
              </a>
            </div>
          </div>
          </Reveal>
        </div>

        {/* 5. Related Blog Section (Full Width max-w-7xl with Luxury Obsidian Card Design) */}
        {relatedPosts.length > 0 && (
          <section id="related-blogs" className="w-full pt-12 sm:pt-16 border-t border-white/[0.08] space-y-8">
            <Reveal variant="up">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-400/10 text-amber-400 border border-amber-400/20 mb-2">
                  <Sparkles className="w-3 h-3" />
                  <span>Solar Engineering Series</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Related Blog
                </h3>
              </div>
              <Link
                href="/blogs"
                className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1.5 transition"
              >
                <span>View All Articles</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {relatedPosts.map((b, idx) => (
                <Reveal key={b.id} variant="up" delay={(idx % 3) * 100}>
                <article
                  className="h-full group relative rounded-[28px] border border-white/[0.08] bg-[#0e0e13] hover:border-amber-400/40 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between overflow-hidden shadow-2xl hover:shadow-[0_12px_40px_rgba(245,158,11,0.15)] ssx-sheen"
                >
                  {/* 1. Article Image Card with Dynamic DB Thumbnail & Overlays */}
                  <div className="p-3 pb-0">
                    <div className="relative w-full h-48 sm:h-52 rounded-2xl overflow-hidden bg-slate-950 border border-white/[0.05]">
                      <img
                        src={b.thumbnailUrl || "/images/hero/01-soft-water.jpg"}
                        alt={b.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      />

                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

                      {/* Category Pill Top Left */}
                      <div className="absolute top-3 left-3 z-10">
                        <span className="px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-black/85 text-white border border-white/15 backdrop-blur-md shadow-lg">
                          {b.category}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 2. Text Content */}
                  <div className="px-5 pt-4 pb-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <Link href={`/blogs/${b.slug}`}>
                        <h4 className="text-base sm:text-lg font-bold text-white group-hover:text-amber-400 transition-colors leading-snug line-clamp-2 cursor-pointer">
                          {b.title}
                        </h4>
                      </Link>

                      <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-2">
                        {b.summary}
                      </p>
                    </div>

                    {/* 3. Action Row: Common Theme Read Article Button & Like Button */}
                    <div className="pt-4 mt-2 border-t border-white/[0.06] flex items-center justify-between gap-2.5">
                      <Link
                        href={`/blogs/${b.slug}`}
                        className="btn-luxury-primary flex-1 py-3 px-4 text-xs tracking-wider"
                      >
                        <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Read Article</span>
                        <ArrowRight className="w-3.5 h-3.5 text-amber-400 ml-0.5 shrink-0" />
                      </Link>

                      <BlogLikeButton
                        blogId={b.id}
                        initialLikes={b.likes || 0}
                        variant="card"
                      />
                    </div>
                  </div>
                </article>
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Global Comprehensive Footer */}
      <Footer />

      {/* Booking Modal */}
      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialService="ONE_TIME_CLEANING"
        initialPrice={999}
        initialCapacity={5}
      />

      {/* Login Drawer */}
      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(user));
          } catch {}
          setLoginOpen(false);
        }}
      />
    </div>
  );
}
