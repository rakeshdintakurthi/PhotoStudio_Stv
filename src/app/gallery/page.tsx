import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { ArrowRight, Download, Globe, Images, Lock } from "lucide-react";
import { getStudioSettings } from "@/lib/db";
import { getR2Client, getR2Config } from "@/lib/r2";
import { isPrivateGalleryUnlocked } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { PrivateGalleryGate } from "@/components/PrivateGalleryGate";
import { PageViewTracker } from "@/components/PageViewTracker";

async function R2GalleryContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; view?: string }>;
}) {
  await connection();
  const settings = await getStudioSettings();
  const { token, view } = await searchParams;
  const isPrivateView = view === "private";

  const hasPrivateAccess = isPrivateView ? await isPrivateGalleryUnlocked() : true;

  let images: { key: string; url: string }[] = [];
  let nextToken: string | undefined;
  let configError = "";

  if (!isPrivateView || hasPrivateAccess) {
    try {
      const { bucket, publicUrl } = getR2Config();
      if (!publicUrl) {
        configError = "R2_PUBLIC_URL is not configured yet.";
      } else {
        const r2 = getR2Client();
        const res = await r2.send(
          new ListObjectsV2Command({
            Bucket: bucket,
            Prefix: isPrivateView ? "private-gallery/" : "gallery/",
            MaxKeys: 30,
            ContinuationToken: token || undefined,
          })
        );

        images = (res.Contents ?? [])
          .filter(
            (obj) =>
              Boolean(obj.Key) &&
              !obj.Key!.endsWith("/") &&
              !obj.Key!.endsWith(".passcode.json")
          )
          .map((obj) => ({
            key: obj.Key!,
            url: `${publicUrl}/${obj.Key}`,
          }));

        if (res.IsTruncated && res.NextContinuationToken) {
          nextToken = res.NextContinuationToken;
        }
      }
    } catch (err) {
      configError =
        err instanceof Error ? err.message : "Cloudflare R2 is not configured yet.";
    }
  }

  const baseGalleryHref = isPrivateView ? "/gallery?view=private" : "/gallery";
  const nextPageHref = isPrivateView
    ? `/gallery?view=private&token=${encodeURIComponent(nextToken || "")}`
    : `/gallery?token=${encodeURIComponent(nextToken || "")}`;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PageViewTracker />
      <Navbar settings={settings} />

      <main className="flex-1">
        <section className="border-b border-slate-200 bg-slate-50 py-14 sm:py-16">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6 lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C81E2B]">
                {isPrivateView ? "Private Collection" : "Live Feed"}
              </p>
              <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#132247] sm:text-5xl">
                {isPrivateView ? "Private Photo Gallery" : "Public Photo Gallery"}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                {isPrivateView
                  ? "Protected studio photographs visible only to authorized viewers."
                  : "Recently uploaded studio photographs, newest first."}
              </p>
              <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#132247] to-[#C81E2B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs">
                <span>✨ Happy New Year 2026!</span>
                <span>•</span>
                <span className="text-[#FDE047]">
                  మీకు మరియు మీ కుటుంబ సభ్యులకు నూతన సంవత్సర శుభాకాంక్షలు
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-full border border-slate-200 bg-white p-1">
                <Link
                  href="/gallery"
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    !isPrivateView
                      ? "bg-[#132247] text-white"
                      : "text-slate-600 hover:text-[#132247]"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Public Photos
                </Link>
                <Link
                  href="/gallery?view=private"
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    isPrivateView
                      ? "bg-[#132247] text-white"
                      : "text-slate-600 hover:text-[#132247]"
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Private Photos
                </Link>
              </div>

              <Link
                href="/galleries"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#132247] transition hover:border-[#132247]"
              >
                <Images className="h-3.5 w-3.5 text-[#C81E2B]" />
                Browse School Albums
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {isPrivateView && !hasPrivateAccess ? (
            <PrivateGalleryGate />
          ) : configError ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <p className="font-editorial text-2xl font-semibold text-[#132247]">
                Gallery Storage Setup Pending
              </p>
              <p className="mt-2 text-sm text-slate-600">{configError}</p>
            </div>
          ) : images.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <p className="font-editorial text-2xl font-semibold text-[#132247]">
                {isPrivateView ? "No private photos uploaded yet" : "No photos uploaded yet"}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Upload images from the Admin Dashboard → R2 Gallery Upload tab to see them here.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {images.map((img) => (
                  <div
                    key={img.key}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <a href={img.url} target="_blank" rel="noreferrer" className="block">
                      <img
                        src={img.url}
                        alt={img.key}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </a>
                    <a
                      href={`/api/r2-photos/download?key=${encodeURIComponent(img.key)}`}
                      className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#132247]/90 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#132247]"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </a>
                  </div>
                ))}
              </div>

              {(token || nextToken) && (
                <div className="mt-10 flex items-center justify-center gap-4">
                  {token && (
                    <Link
                      href={baseGalleryHref}
                      className="rounded-full border border-slate-200 px-6 py-2.5 text-sm font-semibold text-[#132247] transition hover:border-[#132247]"
                    >
                      First page
                    </Link>
                  )}
                  {nextToken && (
                    <Link
                      href={nextPageHref}
                      className="inline-flex items-center gap-2 rounded-full bg-[#132247] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e3368]"
                    >
                      Next page
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <Footer settings={settings} />
      <FloatingWhatsApp whatsapp={settings.whatsapp} studioName={settings.studio_name} />
    </div>
  );
}

export default function R2GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; view?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-slate-500">
          Loading gallery...
        </div>
      }
    >
      <R2GalleryContent searchParams={searchParams} />
    </Suspense>
  );
}
