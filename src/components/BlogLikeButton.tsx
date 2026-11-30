"use client";

import React, { useState, useEffect } from "react";
import { Heart } from "lucide-react";

interface BlogLikeButtonProps {
  blogId: number | string;
  initialLikes?: number;
  variant?: "card" | "detail";
  className?: string;
}

export default function BlogLikeButton({
  blogId,
  initialLikes = 0,
  variant = "card",
  className = "",
}: BlogLikeButtonProps) {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(initialLikes);
  const [animating, setAnimating] = useState(false);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  // Check localStorage for liked status on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_liked_blogs");
      if (stored) {
        const likedIds = JSON.parse(stored);
        if (Array.isArray(likedIds) && likedIds.includes(String(blogId))) {
          setLiked(true);
        }
      }
    } catch {}
  }, [blogId]);

  // Keep likesCount in sync with prop if it changes
  useEffect(() => {
    setLikesCount(initialLikes);
  }, [initialLikes]);

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const newLikedState = !liked;
    const newCount = newLikedState ? likesCount + 1 : Math.max(0, likesCount - 1);

    // Optimistic UI update
    setLiked(newLikedState);
    setLikesCount(newCount);

    // Update localStorage
    try {
      const stored = localStorage.getItem("ssx_liked_blogs");
      let likedIds: string[] = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(likedIds)) likedIds = [];

      const idStr = String(blogId);
      if (newLikedState) {
        if (!likedIds.includes(idStr)) likedIds.push(idStr);
      } else {
        likedIds = likedIds.filter((id) => id !== idStr);
      }
      localStorage.setItem("ssx_liked_blogs", JSON.stringify(likedIds));
    } catch {}

    // Trigger Instagram / YouTube style heart bounce & burst
    if (newLikedState) {
      setAnimating(true);
      // Spawn 6 radial burst particles
      const burstAngles = [0, 60, 120, 180, 240, 300];
      const newParticles = burstAngles.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const distance = 26 + (i % 2) * 8;
        return {
          id: Date.now() + i,
          x: Math.round(Math.cos(rad) * distance),
          y: Math.round(Math.sin(rad) * distance),
        };
      });
      setParticles(newParticles);

      setTimeout(() => {
        setAnimating(false);
        setParticles([]);
      }, 650);
    }

    // Call API with action
    try {
      const res = await fetch(`/api/blogs/${blogId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: newLikedState ? "like" : "unlike" }),
      });
      const data = await res.json();
      if (data?.success && typeof data.likes === "number") {
        setLikesCount(data.likes);
      }
    } catch (err) {
      // Revert if API fails
      setLiked(!newLikedState);
      setLikesCount(likesCount);
    }
  };

  if (variant === "detail") {
    return (
      <div className="relative inline-flex items-center">
        {/* Floating Burst Particles on Like */}
        {particles.map((p) => (
          <span
            key={p.id}
            style={
              {
                "--fly-x": `${p.x}px`,
                "--fly-y": `${p.y}px`,
              } as React.CSSProperties
            }
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-rose-500 animate-particle-fly pointer-events-none z-30 shadow-[0_0_8px_rgba(244,63,94,0.9)]"
          />
        ))}

        <button
          type="button"
          onClick={handleToggleLike}
          className={`relative px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-md ${
            liked
              ? "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-[0_0_25px_rgba(244,63,94,0.5)] border border-rose-400"
              : "bg-zinc-900/90 border border-white/15 text-zinc-300 hover:text-rose-400 hover:border-rose-400/40"
          } ${className}`}
          title={liked ? "Unlike Article" : "Like Article"}
        >
          <Heart
            className={`w-4 h-4 transition-transform duration-300 ${
              liked ? "fill-white text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" : "text-zinc-400"
            } ${animating ? "animate-heart-burst" : ""}`}
          />
          <span className="tabular-nums font-bold">{likesCount}</span>
        </button>
      </div>
    );
  }

  // Card Variant
  return (
    <div className="relative inline-flex items-center">
      {/* Floating Burst Particles on Like */}
      {particles.map((p) => (
        <span
          key={p.id}
          style={
            {
              "--fly-x": `${p.x}px`,
              "--fly-y": `${p.y}px`,
            } as React.CSSProperties
          }
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-rose-500 animate-particle-fly pointer-events-none z-30 shadow-[0_0_8px_rgba(244,63,94,0.9)]"
        />
      ))}

      <button
        type="button"
        onClick={handleToggleLike}
        className={`relative p-3 rounded-2xl border transition-all flex items-center gap-1.5 cursor-pointer active:scale-90 ${
          liked
            ? "bg-rose-500/20 border-rose-500/60 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.35)]"
            : "bg-zinc-900/90 border-white/10 hover:border-rose-400/40 text-zinc-300 hover:text-rose-400"
        } ${className}`}
        title={liked ? "Unlike Article" : "Like Article"}
      >
        <Heart
          className={`w-4 h-4 transition-transform duration-300 ${
            liked ? "fill-rose-500 text-rose-500" : ""
          } ${animating ? "animate-heart-burst" : ""}`}
        />
        <span className="text-xs font-bold tabular-nums">{likesCount}</span>
      </button>
    </div>
  );
}
