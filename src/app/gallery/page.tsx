import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { ArrowRight, Images } from "lucide-react";
import { getStudioSettings } from "@/lib/db";
import { getR2Client, getR2Config } from "@/lib/r2";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";

async function R2GalleryContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  await connection();
  const settings = await getStudioSettings();
  const { token } = await searchParams;

  let images: { key: string; url: string }[] = [];
  let nextToken: string | undefined;
  let configError = "";

  try {
    const { bucket, publicUrl } = getR2Config();
    if (!publicUrl) {
      configError = "R2_PUBLIC_URL is not configured yet.";
    } else {
      const r2 = getR2Client();
      const res = await r2.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: "gallery/",
          MaxKeys: 30,
          ContinuationToken: token || undefined,
        })
      );

      images = (res.Contents ?? [])
        .filter((obj) => Boolean(obj.Key) && !obj.Key!.endsWith("/"))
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

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar settings={settings} />

      <main className="flex-1">
        <section className="border-b border-slate-200 bg-slate-50 py-14 sm:py-16">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6 lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C81E2B]">
                Live Feed
              </p>
              <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#132247] sm:text-5xl">
                Public Photo Gallery
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Recently uploaded studio photographs, newest first.
              </p>
              <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#132247] to-[#C81E2B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs">
                <span>✨ Happy New Year 2026!</span>
                <span>•</span>
                <span className="text-[#FDE047]">
                  మీకు మరియు మీ కుటుంబ సభ్యులకు నూతన సంవత్సర శుభాకాంక్షలు
                </span>
              </p>
            </div>
            <Link
              href="/galleries"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#132247] transition hover:border-[#132247]"
            >
              <Images className="h-3.5 w-3.5 text-[#C81E2B]" />
              Browse School Albums
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {configError ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <p className="font-editorial text-2xl font-semibold text-[#132247]">
                Gallery Storage Setup Pending
              </p>
              <p className="mt-2 text-sm text-slate-600">{configError}</p>
            </div>
          ) : images.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <p className="font-editorial text-2xl font-semibold text-[#132247]">
                No photos uploaded yet
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Upload images from the Admin Dashboard → R2 Gallery Upload tab to see them here.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {images.map((img) => (
                  <a
                    key={img.key}
                    href={img.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <img
                      src={img.url}
                      alt={img.key}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </a>
                ))}
              </div>

              {(token || nextToken) && (
                <div className="mt-10 flex items-center justify-center gap-4">
                  {token && (
                    <Link
                      href="/gallery"
                      className="rounded-full border border-slate-200 px-6 py-2.5 text-sm font-semibold text-[#132247] transition hover:border-[#132247]"
                    >
                      First page
                    </Link>
                  )}
                  {nextToken && (
                    <Link
                      href={`/gallery?token=${encodeURIComponent(nextToken)}`}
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
  searchParams: Promise<{ token?: string }>;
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
