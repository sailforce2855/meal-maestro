"use client";

import { useEffect, useState } from "react";

/**
 * Keeps the screen on while the component is mounted. Returns whether that
 * works right now: browsers only allow it over https (or localhost), and may
 * refuse it, for example in battery saver mode.
 */
export function useWakeLock(): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let unmounted = false;
    let pending = false;
    let lock: WakeLockSentinel | null = null;

    const request = async () => {
      if (pending || lock || document.visibilityState !== "visible") return;
      pending = true;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (unmounted) {
          await sentinel.release();
          return;
        }
        lock = sentinel;
        setActive(true);
        sentinel.addEventListener("release", () => {
          lock = null;
          if (!unmounted) setActive(false);
        });
      } catch {
        // Refused for now; the next tap or return to the page tries again.
      } finally {
        pending = false;
      }
    };

    void request();
    // The browser drops the lock when the page is hidden.
    document.addEventListener("visibilitychange", request);
    document.addEventListener("click", request);
    return () => {
      unmounted = true;
      document.removeEventListener("visibilitychange", request);
      document.removeEventListener("click", request);
      lock?.release().catch(() => undefined);
    };
  }, []);

  return active;
}
