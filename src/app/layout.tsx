import type { Metadata } from "next";
import { Outfit, Inter, Noto_Sans_Telugu } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const notoTelugu = Noto_Sans_Telugu({
  variable: "--font-telugu",
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "STV — Student TV | School & Event Photography",
  description:
    "Students Intellectual Power — Premium photography studio specializing in school photography, annual days, cultural events, graduation ceremonies, and private parent gallery sharing.",
  verification: {
    google: "GZnu8V034B4HW5g-OYzIAFCVuSTCyMHjNSqp0B--nNA",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${inter.variable} ${notoTelugu.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#0F172A]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
