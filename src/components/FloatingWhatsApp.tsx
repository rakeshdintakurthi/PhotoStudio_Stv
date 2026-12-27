"use client";

import { MessageCircle } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export function FloatingWhatsApp({ whatsapp, studioName }: { whatsapp: string; studioName: string }) {
  const { t } = useLanguage();
  if (!whatsapp) return null;
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    `Hello ${studioName}, I would like to inquire about school/event photography.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#0F1A36] px-4 py-3 text-sm font-medium text-white shadow-lg ring-1 ring-white/20 transition-all hover:-translate-y-0.5 hover:bg-[#162447]"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#25D366] text-white">
        <MessageCircle className="h-3.5 w-3.5" />
      </span>
      <span className="hidden sm:inline">{t.contact.whatsappFloat}</span>
    </a>
  );
}
