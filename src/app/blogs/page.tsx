"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  ArrowRight,
  Sparkles,
  BookOpen,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import BlogLikeButton from "@/components/BlogLikeButton";
import { Reveal, ScrollProgressBeam } from "@/components/Reveal";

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

export default function BlogsDirectoryPage() {
  const router = useRouter();
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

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

    // 3. Fetch published blogs
    fetch("/api/blogs?status=PUBLISHED&limit=100")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.blogs)) {
          setBlogs(data.blogs);
        }
      })
      .catch((err) => console.error("Error fetching blogs directory:", err))
      .finally(() => setLoading(false));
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

  return (
    <div className="min-h-screen bg-[#08080A] text-zinc-100 flex flex-col justify-between selection:bg-amber-400 selection:text-black relative">
      <ScrollProgressBeam />

      {/* 1. Full-Featured Main Navbar with All Options */}
      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* 2. Standalone Luxury Hero Header */}
      <div className="relative w-full py-20 sm:py-28 overflow-hidden border-b border-white/[0.08]">
        {/* Background Image with Cinematic Overlays */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572512/solarshinex/services/residential-cleaning-cover.jpg"
            alt="SolarShineX Solar Cleaning Engineering Guides"
            className="w-full h-full object-cover object-center filter brightness-[0.38] contrast-[1.15] animate-ssx-kenburns"
          />
          {/* Gradients */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#08080A]/90 via-[#08080A]/60 to-[#08080A]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#08080A]/80 via-transparent to-[#08080A]/80" />
          <div className="absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-[#08080A] to-transparent pointer-events-none" />
          <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[#08080A] to-transparent pointer-events-none" />
        </div>

        <Reveal variant="up">
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-wide bg-black/60 backdrop-blur-md text-amber-300 border border-amber-500/40 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>Solar Engineering Repository</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight uppercase">
            Solar Insights &amp;{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500">
              Technical Guides
            </span>
          </h1>

          <p className="text-zinc-300 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl mx-auto font-medium">
            Practical solar engineering guides, dust soiling telemetry, pure water chemistry, and plant yield diagnostics from the SolarShineX research desk.
          </p>
        </div>
        </Reveal>
      </div>

      {/* 3. Blog Posts Grid (Filters removed as requested) */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full overflow-x-clip">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-3xl border border-white/[0.08] bg-[#121216]/90 p-5 space-y-4 animate-pulse"
              >
                <div className="w-full h-52 bg-zinc-900 rounded-2xl" />
                <div className="h-4 w-28 bg-zinc-900 rounded-full" />
                <div className="h-6 w-3/4 bg-zinc-900 rounded-lg" />
                <div className="h-12 w-full bg-zinc-900 rounded-lg" />
              </div>
            ))}
          </div>
        ) : blogs.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0F0F13] border border-white/[0.08] flex items-center justify-center text-zinc-400 mx-auto">
              <FileText className="w-7 h-7 text-zinc-400" />
            </div>
            <h3 className="text-base font-bold text-white">No Articles Available</h3>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              Engineering guides are currently being prepared by our research desk. Check back shortly.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {blogs.map((b, idx) => (
              <Reveal key={b.id} variant="up" delay={(idx % 3) * 100}>
              <article
                className="h-full group relative rounded-[28px] border border-white/[0.08] bg-[#0e0e13] hover:border-amber-400/40 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between overflow-hidden shadow-2xl hover:shadow-[0_12px_40px_rgba(245,158,11,0.15)] ssx-sheen"
              >
                {/* 1. Article Image Card with Category Badge */}
                <div className="p-3 pb-0">
                  <div className="relative w-full h-52 sm:h-56 rounded-2xl overflow-hidden bg-[#08080A] border border-white/[0.05]">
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
                      <h2 className="text-lg sm:text-xl font-bold text-white group-hover:text-amber-400 transition-colors leading-snug line-clamp-2 cursor-pointer">
                        {b.title}
                      </h2>
                    </Link>

                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-2">
                      {b.summary}
                    </p>
                  </div>

                  {/* 3. Action Row: Common Theme Read Article Button & Like Button (Share removed) */}
                  <div className="pt-4 mt-2 border-t border-white/[0.06] flex items-center justify-between gap-2.5">
                    {/* Common Signature Theme (Dark Obsidian Pill with Gold Border - matching Book Cleaning) */}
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
              </Reveal>
            ))}
          </div>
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
