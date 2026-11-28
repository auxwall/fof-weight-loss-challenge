"use client";

import { useEffect } from "react";

/**
 * Keeps the screen awake using the Screen Wake Lock API while the component is mounted.
 * Automatically re-acquires the lock when the tab becomes visible again or on user interaction.
 */
export function useScreenWakeLock() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      return;
    }

    let wakeLock: WakeLockSentinel | null = null;
    let isDisposed = false;

    const requestWakeLock = async () => {
      if (isDisposed || document.visibilityState !== "visible") return;
      try {
        if (wakeLock && !wakeLock.released) return;
        wakeLock = await navigator.wakeLock.request("screen");
      } catch {
        // Ignore if battery saver / browser policy blocks wake lock until user gesture
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        requestWakeLock();
      }
    };

    const handleUserGesture = () => {
      if (!wakeLock || wakeLock.released) {
        requestWakeLock();
      }
    };

    requestWakeLock();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pointerdown", handleUserGesture, { passive: true });
    window.addEventListener("keydown", handleUserGesture, { passive: true });

    return () => {
      isDisposed = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pointerdown", handleUserGesture);
      window.removeEventListener("keydown", handleUserGesture);
      if (wakeLock && !wakeLock.released) {
        wakeLock.release().catch(() => {});
      }
    };
  }, []);
}
