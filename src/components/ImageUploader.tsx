"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ExternalLink, Upload } from "lucide-react";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

interface FailedUpload {
  name: string;
  reason: string;
}

export function ImageUploader({ onUploaded }: { onUploaded?: () => void }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [successCount, setSuccessCount] = useState(0);
  const [failedFiles, setFailedFiles] = useState<FailedUpload[]>([]);

  async function handleFileSelect(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || uploading) return;
    const files = Array.from(fileList);

    const validFiles: File[] = [];
    const initialFailures: FailedUpload[] = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        initialFailures.push({
          name: file.name,
          reason: "Unsupported format. Only JPEG, PNG, WebP, and GIF are allowed.",
        });
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        initialFailures.push({
          name: file.name,
          reason: "File exceeds the 10 MB limit.",
        });
        continue;
      }
      validFiles.push(file);
    }

    setFailedFiles(initialFailures);
    setSuccessCount(0);

    if (validFiles.length === 0) {
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    setProgress({ done: 0, total: validFiles.length });

    let uploadedOk = 0;
    const failures = [...initialFailures];

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      try {
        const signRes = await fetch("/api/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentType: file.type }),
        });

        if (!signRes.ok) {
          const errData = (await signRes.json().catch(() => ({}))) as { error?: string };
          throw new Error(errData.error || `Failed to sign upload (${signRes.status})`);
        }

        const { url } = (await signRes.json()) as { url: string; key: string };

        const putRes = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });

        if (!putRes.ok) {
          throw new Error(`R2 upload failed (${putRes.status})`);
        }

        uploadedOk++;
        setSuccessCount(uploadedOk);
      } catch (err) {
        failures.push({
          name: file.name,
          reason: err instanceof Error ? err.message : "Upload failed.",
        });
        setFailedFiles([...failures]);
      } finally {
        setProgress({ done: i + 1, total: validFiles.length });
      }
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
    if (uploadedOk > 0 && onUploaded) onUploaded();
  }

  const pct = progress ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#121110] sm:text-3xl">
            Public Gallery Uploader (Cloudflare R2)
          </h2>
          <p className="mt-1 text-sm text-[#6D675F]">
            Upload JPEG, PNG, WebP, or GIF images (max 10 MB each) directly to the public{" "}
            <code className="rounded bg-[#F1ECE3] px-1.5 py-0.5 text-xs">/gallery</code> feed.
          </p>
        </div>
        <Link
          href="/gallery"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-4 py-2 text-xs font-semibold text-[#121110] transition hover:border-[#B8924A]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View /gallery
        </Link>
      </div>

      <div className="mt-6">
        <label
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
            uploading
              ? "cursor-not-allowed border-[#E5DEC9] bg-[#FAF8F5] opacity-60"
              : "cursor-pointer border-[#C9A45C]/70 bg-[#FAF8F5] hover:border-[#B8924A] hover:bg-[#F1ECE3]/40"
          }`}
        >
          <Upload className="h-8 w-8 text-[#B8924A]" />
          <span className="mt-3 text-sm font-semibold text-[#121110]">
            {uploading ? "Uploading images to R2..." : "Select one or more images to upload"}
          </span>
          <span className="mt-1 text-xs text-[#6D675F]">
            JPEG, PNG, WebP, or GIF • Maximum 10 MB per file
          </span>
          <input
            ref={inputRef}
            type="file"
            multiple
            disabled={uploading}
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="mt-4 rounded-full bg-[#121110] px-6 py-2.5 text-xs font-semibold text-[#FAF8F5] transition hover:bg-[#272420] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? `Uploading (${pct}%)...` : "Choose Files"}
          </button>
        </label>
      </div>

      {progress && (
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#121110]">
            <span>
              Progress: {progress.done} / {progress.total} files
            </span>
            <span>{pct}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E5DEC9]">
            <div
              className="h-full bg-[#B8924A] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {successCount > 0 && !uploading && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Successfully uploaded {successCount} {successCount === 1 ? "image" : "images"} to
            Cloudflare R2.
          </span>
        </div>
      )}

      {failedFiles.length > 0 && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>Failed Files ({failedFiles.length})</span>
          </div>
          <ul className="mt-2 space-y-1 text-xs text-red-700">
            {failedFiles.map((f, idx) => (
              <li key={`${f.name}-${idx}`}>
                <strong>{f.name}:</strong> {f.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
