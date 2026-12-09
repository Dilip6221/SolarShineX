"use client";

import { useEffect, useRef } from "react";

interface OverlayEntry {
  id: string;
  key: string;
  urlAtOpen: string;
  closeOnEscape: boolean;
  onClose: () => void;
}

const overlayStack: OverlayEntry[] = [];
let globalListenersAttached = false;
let ignorePopCount = 0;
let seqCounter = 0;

// Ref-counted body/html scroll lock so stacked modals never unlock prematurely
let scrollLockCount = 0;
let lockedScrollY = 0;
let savedStyles: {
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyOverflow: string;
  bodyPosition: string;
  bodyTop: string;
  bodyWidth: string;
  bodyOverscroll: string;
} | null = null;

function acquireScrollLock() {
  if (typeof window === "undefined") return;
  if (scrollLockCount === 0) {
    lockedScrollY = window.scrollY;
    savedStyles = {
      htmlOverflow: document.documentElement.style.overflow,
      htmlOverscroll: document.documentElement.style.overscrollBehavior,
      bodyOverflow: document.body.style.overflow,
      bodyPosition: document.body.style.position,
      bodyTop: document.body.style.top,
      bodyWidth: document.body.style.width,
      bodyOverscroll: document.body.style.overscrollBehavior,
    };

    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.body.style.position = "fixed";
    document.body.style.top = `-${lockedScrollY}px`;
    document.body.style.width = "100%";
  }
  scrollLockCount += 1;
}

function releaseScrollLock() {
  if (typeof window === "undefined" || scrollLockCount === 0) return;
  scrollLockCount -= 1;
  if (scrollLockCount === 0 && savedStyles) {
    const styles = savedStyles;
    const restoreY = lockedScrollY;
    savedStyles = null;

    document.documentElement.style.overflow = styles.htmlOverflow;
    document.documentElement.style.overscrollBehavior = styles.htmlOverscroll;
    document.body.style.overflow = styles.bodyOverflow;
    document.body.style.overscrollBehavior = styles.bodyOverscroll;
    document.body.style.position = styles.bodyPosition;
    document.body.style.top = styles.bodyTop;
    document.body.style.width = styles.bodyWidth;

    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, restoreY);
    requestAnimationFrame(() => {
      document.documentElement.style.scrollBehavior = "";
    });
  }
}

function ensureGlobalOverlayListeners() {
  if (typeof window === "undefined" || globalListenersAttached) return;
  globalListenersAttached = true;

  // Capture phase runs before Next.js AppRouter popstate handler
  window.addEventListener(
    "popstate",
    (e: PopStateEvent) => {
      if (ignorePopCount > 0) {
        ignorePopCount -= 1;
        e.stopImmediatePropagation();
        return;
      }

      if (overlayStack.length > 0) {
        const top = overlayStack.pop()!;
        e.stopImmediatePropagation();
        top.onClose();
      }
    },
    true
  );

  window.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key !== "Escape" || overlayStack.length === 0) return;
    const top = overlayStack[overlayStack.length - 1];
    if (top.closeOnEscape) {
      e.stopPropagation();
      top.onClose();
    }
  });
}

/**
 * Locks background html + body scroll cleanly with reference counting.
 * Useful for non-dismissible overlays (e.g., locked session screen).
 */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    acquireScrollLock();
    return () => {
      releaseScrollLock();
    };
  }, [locked]);
}

/**
 * Enforces:
 * 1. Ref-counted background scroll lock while overlay is open.
 * 2. One-step browser/hardware Back closes the overlay instead of leaving the page.
 * 3. Clean history unwind if closed from UI (without disturbing route changes).
 * 4. Escape key dismissal for topmost overlay.
 */
export function useOverlayBehavior(
  isOpen: boolean,
  onClose: () => void,
  key: string,
  options?: { lockScroll?: boolean; closeOnEscape?: boolean }
) {
  const onCloseRef = useRef(onClose);
  const lockScroll = options?.lockScroll ?? true;
  const closeOnEscape = options?.closeOnEscape ?? true;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useBodyScrollLock(isOpen && lockScroll);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;

    ensureGlobalOverlayListeners();

    const cleanKey = key.replace(/[^a-zA-Z0-9_-]/g, "-");
    const entryId = `ssx-overlay-${++seqCounter}-${cleanKey}`;
    const urlAtOpen = `${window.location.pathname}${window.location.search}`;

    const entry: OverlayEntry = {
      id: entryId,
      key: cleanKey,
      urlAtOpen,
      closeOnEscape,
      onClose: () => onCloseRef.current(),
    };

    overlayStack.push(entry);

    window.history.pushState(
      { ...(window.history.state || {}), ssxOverlayId: entryId },
      "",
      `${urlAtOpen}#${cleanKey}`
    );

    return () => {
      const idx = overlayStack.findIndex((item) => item.id === entryId);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (
          currentUrl === urlAtOpen &&
          window.history.state?.ssxOverlayId === entryId
        ) {
          ignorePopCount += 1;
          window.history.back();
        }
      }
    };
  }, [isOpen, key, closeOnEscape]);
}
