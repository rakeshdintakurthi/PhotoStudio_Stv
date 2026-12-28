"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof TRANSLATIONS)["en"] | (typeof TRANSLATIONS)["te"];
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  t: TRANSLATIONS.en,
});

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("stv-lang-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("stv-lang-change", callback);
  };
}

function getSnapshot(): Lang {
  const saved = window.localStorage.getItem("stv_lang");
  return saved === "te" ? "te" : "en";
}

function getServerSnapshot(): Lang {
  return "en";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function setLang(next: Lang) {
    window.localStorage.setItem("stv_lang", next);
    window.dispatchEvent(new Event("stv-lang-change"));
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
