"use client";

import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";

export function NewYearPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("stv_ny2027_popup_closed") === "1") {
        return;
      }
    } catch {
      // ignore storage errors
    }

    const introSeen = (() => {
      try {
        return window.sessionStorage.getItem("stv_intro_seen") === "1";
      } catch {
        return true;
      }
    })();

    // If intro is playing, wait until it finishes (~5.3s); otherwise open shortly after load
    const timer = window.setTimeout(() => setOpen(true), introSeen ? 400 : 5400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function handleClose() {
    setOpen(false);
    try {
      window.sessionStorage.setItem("stv_ny2027_popup_closed", "1");
    } catch {
      // ignore
    }
  }

  return (
    <>
      {/* Subtle floating trigger to reopen wishes anytime */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 left-5 z-30 inline-flex items-center gap-2 rounded-full border border-[#E2B76B]/60 bg-[#0F1A36] px-4 py-2 text-xs font-semibold text-[#FDE047] shadow-lg transition hover:scale-105 hover:bg-[#132247]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          New Year 2027 Wishes
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Happy New Year 2027 Wishes"
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[#E2B76B]/50 bg-[#0B1328] shadow-2xl"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close New Year greeting"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-[#C81E2B]"
            >
              <X className="h-4 w-4" />
            </button>

            <img
              src="/branding/new-year-2027.jpg"
              alt="STV - Student TV Happy New Year 2027 Wishes"
              className="h-auto w-full object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
