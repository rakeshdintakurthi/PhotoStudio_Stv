"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, RefreshCw, Trash2, Upload } from "lucide-react";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function ScrollingImagesManager() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [images, setImages] = useState<{ key: string; url: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const loadImages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/r2-photos?visibility=scrolling");
      if (res.ok) {
        const data = (await res.json()) as { images?: { key: string; url: string }[] };
        setImages(data.images ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  function handleSelect(list: FileList | null) {
    if (!list) return;
    setErrorMsg("");
    setSuccessMsg("");
    const valid: File[] = [];
    for (const f of Array.from(list)) {
      if (!ALLOWED_TYPES.has(f.type.toLowerCase())) {
        setErrorMsg("Only JPEG, PNG, WebP, and GIF images are supported.");
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        setErrorMsg("Each image must be 10 MB or smaller.");
        continue;
      }
      valid.push(f);
    }
    setFiles(valid);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleUpload() {
    if (files.length === 0 || uploading) return;
    setUploading(true);
    setErrorMsg("");
    setSuccessMsg("");
    setProgress({ done: 0, total: files.length });

    let okCount = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const signRes = await fetch("/api/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentType: file.type, visibility: "scrolling" }),
        });
        if (!signRes.ok) throw new Error("Failed to sign upload.");
        const { url, key } = (await signRes.json()) as { url: string; key: string };

        const putRes = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
        if (!putRes.ok) throw new Error("Upload failed.");

        if (title.trim()) {
          await fetch("/api/r2-photos/meta", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              key,
              eventName: title.trim(),
              eventDate: "",
              visibility: "scrolling",
            }),
          }).catch(() => {});
        }
        okCount++;
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
      } finally {
        setProgress({ done: i + 1, total: files.length });
      }
    }

    setUploading(false);
    setFiles([]);
    if (okCount > 0) {
      setTitle("");
      setSuccessMsg(`Uploaded ${okCount} scrolling ${okCount === 1 ? "image" : "images"}!`);
      loadImages();
    }
  }

  async function handleDelete(key: string) {
    if (deletingKey) return;
    setDeletingKey(key);
    try {
      const res = await fetch("/api/r2-photos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (res.ok) {
        setImages((prev) => prev.filter((img) => img.key !== key));
      }
    } finally {
      setDeletingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 shadow-xs sm:p-8">
        <h2 className="font-editorial text-2xl font-semibold text-[#121110]">
          Homepage Scrolling Images
        </h2>
        <p className="mt-1 text-sm text-[#6D675F]">
          Upload images that scroll from left to right at the top of your homepage.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
              Caption / Event Title (Optional)
            </label>
            <input
              type="text"
              value={title}
              disabled={uploading}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Annual Day Highlights 2027"
              className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#121110] outline-none focus:border-[#B8924A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              type="file"
              multiple
              disabled={uploading}
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => handleSelect(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full border border-[#121110] bg-white px-5 py-2.5 text-xs font-semibold text-[#121110] transition hover:bg-[#F1ECE3] disabled:opacity-50"
            >
              <Upload className="h-4 w-4 text-[#B8924A]" />
              Choose Scrolling Images
            </button>

            {files.length > 0 && (
              <button
                type="button"
                disabled={uploading}
                onClick={handleUpload}
                className="inline-flex items-center gap-2 rounded-full bg-[#121110] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#272420] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading
                  ? `Uploading (${progress?.done ?? 0}/${progress?.total ?? 0})...`
                  : `Upload ${files.length} ${files.length === 1 ? "Image" : "Images"}`}
              </button>
            )}
          </div>

          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {errorMsg}
            </p>
          )}
        </div>
      </div>

      {/* Current Scrolling Images */}
      <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#121110]">
              Uploaded Scrolling Images ({images.length})
            </h3>
            <p className="text-xs text-[#6D675F]">
              When uploaded, these images appear in the homepage left-to-right scrolling strip.
            </p>
          </div>
          <button
            type="button"
            onClick={loadImages}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-3.5 py-1.5 text-xs font-semibold text-[#121110] transition hover:border-[#B8924A] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="mt-6 text-center text-xs text-[#6D675F]">Loading scrolling images...</p>
        ) : images.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-[#E5DEC9] bg-[#FAF8F5] p-8 text-center text-xs text-[#6D675F]">
            No custom scrolling images uploaded yet. The homepage is currently showing the default
            STV showcase images.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {images.map((img) => (
              <div
                key={img.key}
                className="group relative overflow-hidden rounded-xl border border-[#E5DEC9] bg-[#FAF8F5]"
              >
                <img
                  src={img.url}
                  alt="Scrolling showcase"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
                <button
                  type="button"
                  disabled={deletingKey === img.key}
                  onClick={() => handleDelete(img.key)}
                  title="Delete scrolling image"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-red-600 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
