"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Star,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

interface PublicGoogleReview {
  id: number;
  authorName: string;
  authorPhotoUrl: string | null;
  authorProfileUrl: string | null;
  rating: number;
  comment: string | null;
  relativeTimeText: string | null;
  publishedAt: string;
  ownerReply: string | null;
  ownerReplyAt: string | null;
  source: string;
}

interface ReviewStats {
  averageRating: number;
  totalCount: number;
  breakdown: Record<number, number>;
}

function GoogleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

function ReviewAvatar({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  const [imgError, setImgError] = useState(false);

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
      />
    );
  }

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white font-black text-sm flex items-center justify-center shrink-0 shadow-inner">
      {initials || "S"}
    </div>
  );
}

export default function GoogleReviewsSection() {
  const [reviews, setReviews] = useState<PublicGoogleReview[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [googleReviewUrl, setGoogleReviewUrl] = useState<string | null>(
    process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() || null
  );
  const [loaded, setLoaded] = useState(false);
  const [virtualIndex, setVirtualIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/api/google-reviews?limit=24")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
          setStats(data.stats || null);
          if (data.googleReviewUrl) {
            setGoogleReviewUrl(data.googleReviewUrl);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const total = reviews.length;
  const activeIndex = total > 0 ? ((virtualIndex % total) + total) % total : 0;

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setVirtualIndex((prev) => prev + 1);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setVirtualIndex((prev) => prev - 1);
  }, [total]);

  // Smooth auto-slider every 4.5s (pauses on hover/touch)
  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const timer = setInterval(goNext, 4500);
    return () => clearInterval(timer);
  }, [total, isPaused, goNext]);

  // Strictly hide entire section when no visible reviews exist in DB (zero flash)
  if (!loaded || reviews.length === 0) {
    return null;
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX !== null) {
      const deltaX = e.changedTouches[0].clientX - startX;
      if (Math.abs(deltaX) > 45) {
        if (deltaX < 0) goNext();
        else goPrev();
      }
    }
    setTimeout(() => setIsPaused(false), 1500);
  };

  const formatIndex = (n: number) => String(n + 1).padStart(2, "0");
  const formatTotal = (n: number) => String(n).padStart(2, "0");

  // Monotonic slot window avoids jump/crossover animations on circular wrap
  const slotOffsets =
    total === 1 ? [0] : total <= 3 ? [-2, -1, 0, 1, 2] : [-3, -2, -1, 0, 1, 2, 3];

  return (
    <section
      id="reviews"
      className="py-24 scroll-mt-20 bg-[#070709] border-t border-white/[0.05] relative overflow-hidden"
    >
      {/* Subtle Radial Warm Glow */}
      <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 w-[620px] h-[260px] bg-amber-500/[0.07] blur-[120px] rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Centered Editorial Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/[0.04] text-zinc-200 border border-white/[0.09]">
            <GoogleIcon className="w-3.5 h-3.5" />
            <span>
              {stats ? `${stats.averageRating.toFixed(1)} ★ Rated` : "5.0 ★ Rated"} •{" "}
              {stats?.totalCount || total} Verified Reviews
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-serif font-semibold text-white tracking-tight leading-[1.15]">
            Words of trust from{" "}
            <span className="italic gold-gradient-text font-bold">
              our solar patrons
            </span>
          </h2>
        </div>
      </div>

      {/* 3D Perspective Auto-Sliding Carousel Stage */}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full max-w-[1440px] mx-auto overflow-hidden py-6 [--slide-gap:290px] sm:[--slide-gap:355px] lg:[--slide-gap:395px]"
      >
        {/* Left & Right Obsidian Vignette Fades */}
        <div className="pointer-events-none hidden sm:block absolute inset-y-0 left-0 w-24 lg:w-44 bg-gradient-to-r from-[#070709] via-[#070709]/75 to-transparent z-40" />
        <div className="pointer-events-none hidden sm:block absolute inset-y-0 right-0 w-24 lg:w-44 bg-gradient-to-l from-[#070709] via-[#070709]/75 to-transparent z-40" />

        <div className="relative h-[340px] sm:h-[360px] flex items-center justify-center">
          {slotOffsets.map((offset) => {
            const slot = virtualIndex + offset;
            const reviewIdx = ((slot % total) + total) % total;
            const review = reviews[reviewIdx];
            if (!review) return null;

            const isCenter = offset === 0;
            const isNear = Math.abs(offset) === 1;
            const isOuter = Math.abs(offset) === 2 && total >= 4;
            const isHidden = !isCenter && !isNear && !isOuter;

            let transformStyle = "translateX(0px) translateY(0px) scale(1) rotate(0deg)";
            if (offset === -1) {
              transformStyle =
                "translateX(calc(-1 * var(--slide-gap))) translateY(14px) scale(0.91) rotate(-2.8deg)";
            } else if (offset === 1) {
              transformStyle =
                "translateX(var(--slide-gap)) translateY(14px) scale(0.91) rotate(2.8deg)";
            } else if (offset === -2) {
              transformStyle =
                "translateX(calc(-2 * var(--slide-gap) + 18px)) translateY(36px) scale(0.83) rotate(-5.2deg)";
            } else if (offset === 2) {
              transformStyle =
                "translateX(calc(2 * var(--slide-gap) - 18px)) translateY(36px) scale(0.83) rotate(5.2deg)";
            } else if (offset <= -3) {
              transformStyle =
                "translateX(calc(-2.4 * var(--slide-gap))) translateY(50px) scale(0.76) rotate(-7deg)";
            } else if (offset >= 3) {
              transformStyle =
                "translateX(calc(2.4 * var(--slide-gap))) translateY(50px) scale(0.76) rotate(7deg)";
            }

            const commentText =
              review.comment || "Verified 5-star solar panel cleaning experience.";

            return (
              <div
                key={slot}
                onClick={() => {
                  if (!isCenter && !isHidden) {
                    setVirtualIndex(slot);
                  }
                }}
                style={{ transform: transformStyle }}
                className={`absolute w-[84vw] max-w-[330px] sm:w-[335px] lg:w-[370px] rounded-[26px] p-6 sm:p-7 flex flex-col justify-between gap-5 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isHidden
                    ? "opacity-0 pointer-events-none z-0"
                    : isCenter
                    ? "z-30 opacity-100 bg-gradient-to-b from-[#17171E] to-[#111116] border border-white/[0.18] shadow-[0_28px_70px_rgba(0,0,0,0.9),0_0_35px_rgba(245,158,11,0.06)]"
                    : isNear
                    ? "z-20 opacity-60 hover:opacity-85 cursor-pointer bg-[#121218]/90 border border-white/[0.08] shadow-2xl"
                    : "z-10 hidden md:flex opacity-25 cursor-pointer bg-[#0E0E13]/85 border border-white/[0.05]"
                }`}
              >
                {/* Top Header inside Card */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <ReviewAvatar
                        name={review.authorName}
                        photoUrl={review.authorPhotoUrl}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-white text-sm sm:text-[15px] truncate">
                          {review.authorName}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="inline-flex items-center gap-1 text-amber-400 text-xs font-bold">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{review.rating.toFixed(1)}</span>
                          </div>
                          <span className="text-zinc-600 text-[10px]">•</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 truncate">
                            <GoogleIcon className="w-3 h-3 shrink-0" />
                            <span>
                              {review.relativeTimeText ||
                                new Date(review.publishedAt).toLocaleDateString(
                                  "en-IN",
                                  { month: "short", year: "numeric" }
                                )}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Oversized Watermark Quote Mark */}
                    <span
                      aria-hidden="true"
                      className="font-serif text-5xl leading-none text-white/[0.07] select-none shrink-0 -mt-1"
                    >
                      &rdquo;
                    </span>
                  </div>

                  {/* Quote Comment */}
                  <p className="text-[13px] sm:text-sm text-zinc-200/95 leading-relaxed line-clamp-5">
                    &ldquo;{commentText}&rdquo;
                  </p>
                </div>

                {/* Footer / Verified Badge or Owner Reply */}
                {review.ownerReply ? (
                  <div className="pt-3 border-t border-white/[0.07] flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-zinc-400 line-clamp-2 leading-snug">
                      <span className="text-amber-300 font-semibold">SolarShineX: </span>
                      {review.ownerReply}
                    </p>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-500">
                    <span className="inline-flex items-center gap-1.5 text-emerald-400/90 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Verified Clean Visit</span>
                    </span>
                    <span className="text-zinc-500">DM Soft Water Wash</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Minimalist Carousel Stepper & CTA */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 flex flex-col items-center gap-5 relative z-10">
        {total > 1 && (
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous review"
              className="w-10 h-10 rounded-full bg-white/[0.03] hover:bg-white/[0.1] border border-white/[0.14] text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 px-2 font-mono text-xs tracking-widest">
              <span className="text-white font-bold">{formatIndex(activeIndex)}</span>
              <span className="w-6 h-[1px] bg-white/15" />
              <span className="text-zinc-500">{formatTotal(total)}</span>
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next review"
              className="w-10 h-10 rounded-full bg-white/[0.03] hover:bg-white/[0.1] border border-white/[0.14] text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer active:scale-95"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div>
          {googleReviewUrl ? (
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.04] hover:bg-amber-400 text-zinc-200 hover:text-zinc-950 border border-white/[0.12] hover:border-amber-400 text-xs font-bold transition"
            >
              <GoogleIcon className="w-3.5 h-3.5" />
              <span>Share Your Experience on Google</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <Link
              href="/bookings"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.04] hover:bg-amber-400 text-zinc-200 hover:text-zinc-950 border border-white/[0.12] hover:border-amber-400 text-xs font-bold transition"
            >
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>Rate Your Completed Service</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
