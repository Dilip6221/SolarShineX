"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const PRELOADER_KEY = "ssx-premium-preloader-seen";

export default function PremiumPreloader() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      if (sessionStorage.getItem(PRELOADER_KEY) === "true") return;
    } catch {}

    setVisible(true);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduceMotion ? 450 : 1800;
    const startedAt = performance.now();
    let frame = 0;

    const updateProgress = (now: number) => {
      const elapsed = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setProgress(Math.min(100, Math.round(eased * 100)));

      if (elapsed < 1) {
        frame = requestAnimationFrame(updateProgress);
      } else {
        setExiting(true);
        window.setTimeout(() => {
          try {
            sessionStorage.setItem(PRELOADER_KEY, "true");
          } catch {}
          document.documentElement.style.overflow = previousOverflow;
          setVisible(false);
        }, reduceMotion ? 120 : 500);
      }
    };

    frame = requestAnimationFrame(updateProgress);

    return () => {
      cancelAnimationFrame(frame);
      document.documentElement.style.overflow = previousOverflow;
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`premium-preloader ${exiting ? "premium-preloader--exiting" : ""}`}
      role="status"
      aria-label={`Loading SolarShineX, ${progress}%`}
      aria-live="polite"
    >
      <div className="premium-preloader__brand">
        <Image
          src="/solarshinexmain.png"
          alt="SolarShineX"
          width={320}
          height={138}
          priority
          className="premium-preloader__logo"
        />
        <p>Professional Solar Maintenance</p>
      </div>

      <div className="premium-preloader__progress" aria-hidden="true">
        <div className="premium-preloader__track">
          <div
            className="premium-preloader__fill"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="premium-preloader__counter">
          {String(progress).padStart(3, "0")}
        </div>
      </div>
    </div>
  );
}
