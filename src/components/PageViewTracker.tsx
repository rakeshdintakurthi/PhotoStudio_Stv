"use client";

import { useEffect } from "react";

export function PageViewTracker() {
  useEffect(() => {
    fetch("/api/analytics/track", { method: "POST" }).catch(() => {
      // ignore tracking errors
    });
  }, []);

  return null;
}
