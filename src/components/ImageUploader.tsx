"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FolderUp,
  Globe,
  Images,
  KeyRound,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const UPLOAD_CONCURRENCY = 4;

type VisibilityMode = "public" | "private";

interface StagedItem {
  file: File;
  mimeType: string;
  displayName: string;
}

interface FailedUpload {
  name: string;
  reason: string;
}

function resolveMimeType(file: File): string {
  const raw = file.type.toLowerCase().trim();
  if (ALLOWED_TYPES.has(raw)) return raw;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TO_MIME[ext] ?? "";
}

export function ImageUploader({ onUploaded }: { onUploaded?: () => void }) {
  const bulkInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const [visibility, setVisibility] = useState<VisibilityMode>("public");
  const [privatePassword, setPrivatePassword] = useState("");
  const [stagedItems, setStagedItems] = useState<StagedItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [successCount, setSuccessCount] = useState(0);
  const [passwordSavedMsg, setPasswordSavedMsg] = useState("");
  const [skippedNonImages, setSkippedNonImages] = useState(0);
  const [failedFiles, setFailedFiles] = useState<FailedUpload[]>([]);

  const [manageVisibility, setManageVisibility] = useState<VisibilityMode>("public");
  const [r2Images, setR2Images] = useState<{ key: string; url: string }[]>([]);
  const [loadingR2, setLoadingR2] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const loadR2Images = useCallback(async (vis: VisibilityMode) => {
    setLoadingR2(true);
    setSelectedKeys(new Set());
    try {
      const res = await fetch(`/api/r2-photos?visibility=${vis}`);
      if (res.ok) {
        const data = (await res.json()) as { images?: { key: string; url: string }[] };
        setR2Images(data.images ?? []);
      }
    } finally {
      setLoadingR2(false);
    }
  }, []);

  useEffect(() => {
    loadR2Images(manageVisibility);
  }, [manageVisibility, loadR2Images]);

  async function handleDeleteR2Image(key: string) {
    if (deletingKey || bulkDeleting) return;
    setDeletingKey(key);
    try {
      const res = await fetch("/api/r2-photos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (res.ok) {
        setR2Images((prev) => prev.filter((img) => img.key !== key));
        setSelectedKeys((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    } finally {
      setDeletingKey(null);
    }
  }

  async function handleBulkDeleteR2() {
    if (selectedKeys.size === 0 || bulkDeleting || deletingKey) return;
    setBulkDeleting(true);
    const keys = Array.from(selectedKeys);
    try {
      const res = await fetch("/api/r2-photos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys }),
      });
      if (res.ok) {
        setR2Images((prev) => prev.filter((img) => !selectedKeys.has(img.key)));
        setSelectedKeys(new Set());
      }
    } finally {
      setBulkDeleting(false);
    }
  }

  function toggleSelectKey(key: string) {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute("webkitdirectory", "");
      folderInputRef.current.setAttribute("directory", "");
    }
  }, []);

  function handleFileSelect(fileList: FileList | null, fromFolder = false) {
    if (!fileList || fileList.length === 0 || uploading) return;
    const files = Array.from(fileList);

    const validItems: StagedItem[] = [];
    const initialFailures: FailedUpload[] = [];
    let nonImageCount = 0;

    for (const file of files) {
      const displayName = file.webkitRelativePath || file.name;
      const mimeType = resolveMimeType(file);

      if (!mimeType) {
        if (fromFolder) {
          nonImageCount++;
        } else {
          initialFailures.push({
            name: displayName,
            reason: "Unsupported format. Only JPEG, PNG, WebP, and GIF are allowed.",
          });
        }
        continue;
      }

      if (file.size > MAX_FILE_BYTES) {
        initialFailures.push({
          name: displayName,
          reason: "File exceeds the 10 MB limit.",
        });
        continue;
      }

      validItems.push({ file, mimeType, displayName });
    }

    setStagedItems(validItems);
    setSkippedNonImages(nonImageCount);
    setFailedFiles(initialFailures);
    setSuccessCount(0);
    setPasswordSavedMsg("");
    setProgress(null);

    if (bulkInputRef.current) bulkInputRef.current.value = "";
    if (folderInputRef.current) folderInputRef.current.value = "";
  }

  async function handleStartUpload() {
    if (stagedItems.length === 0 || uploading) return;

    const trimmedPassword = privatePassword.trim();
    if (visibility === "private" && trimmedPassword.length > 0 && trimmedPassword.length < 4) {
      setFailedFiles([
        {
          name: "Private Password",
          reason: "Password must be at least 4 characters long.",
        },
      ]);
      return;
    }

    setUploading(true);
    setSuccessCount(0);
    setPasswordSavedMsg("");
    setProgress({ done: 0, total: stagedItems.length });

    const failures: FailedUpload[] = [];
    setFailedFiles([]);

    if (visibility === "private" && trimmedPassword.length >= 4) {
      try {
        const pwRes = await fetch("/api/private-gallery/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: trimmedPassword }),
        });
        if (!pwRes.ok) {
          const errData = (await pwRes.json().catch(() => ({}))) as { error?: string };
          throw new Error(errData.error || "Failed to save private gallery password.");
        }
        setPasswordSavedMsg("Private gallery password updated.");
      } catch (err) {
        setFailedFiles([
          {
            name: "Private Password",
            reason: err instanceof Error ? err.message : "Failed to save password.",
          },
        ]);
        setUploading(false);
        setProgress(null);
        return;
      }
    }

    const itemsToUpload = [...stagedItems];
    let nextIndex = 0;
    let doneCount = 0;
    let uploadedOk = 0;
    const targetVisibility = visibility;

    async function worker() {
      while (true) {
        const idx = nextIndex++;
        if (idx >= itemsToUpload.length) return;
        const { file, mimeType, displayName } = itemsToUpload[idx];

        try {
          const signRes = await fetch("/api/sign", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contentType: mimeType, visibility: targetVisibility }),
          });

          if (!signRes.ok) {
            const errData = (await signRes.json().catch(() => ({}))) as { error?: string };
            throw new Error(errData.error || `Failed to sign upload (${signRes.status})`);
          }

          const { url } = (await signRes.json()) as { url: string; key: string };

          const putRes = await fetch(url, {
            method: "PUT",
            headers: { "Content-Type": mimeType },
            body: file,
          });

          if (!putRes.ok) {
            throw new Error(`R2 upload failed (${putRes.status})`);
          }

          uploadedOk++;
          setSuccessCount(uploadedOk);
        } catch (err) {
          failures.push({
            name: displayName,
            reason: err instanceof Error ? err.message : "Upload failed.",
          });
          setFailedFiles([...failures]);
        } finally {
          doneCount++;
          setProgress({ done: doneCount, total: itemsToUpload.length });
        }
      }
    }

    const workerCount = Math.min(UPLOAD_CONCURRENCY, itemsToUpload.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    setUploading(false);
    setStagedItems([]);
    if (uploadedOk > 0) {
      setManageVisibility(targetVisibility);
      loadR2Images(targetVisibility);
      if (onUploaded) onUploaded();
    }
  }

  const pct = progress ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#121110] sm:text-3xl">
            Gallery Uploader (Cloudflare R2)
          </h2>
          <p className="mt-1 text-sm text-[#6D675F]">
            Select bulk images or a folder, choose Public or Private display, then click Upload.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              document.getElementById("manage-r2-photos")?.scrollIntoView({ behavior: "smooth" })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Manage / Delete Photos ({r2Images.length})
          </button>
          <Link
            href="/gallery"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-4 py-2 text-xs font-semibold text-[#121110] transition hover:border-[#B8924A]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public /gallery
          </Link>
          <Link
            href="/gallery?view=private"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-4 py-2 text-xs font-semibold text-[#121110] transition hover:border-[#B8924A]"
          >
            <Lock className="h-3.5 w-3.5" />
            View Private /gallery
          </Link>
        </div>
      </div>

      {/* Display Visibility Selector */}
      <div className="mt-6 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D675F]">
          Photo Display Option
        </p>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => setVisibility("public")}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
              visibility === "public"
                ? "border-[#B8924A] bg-white shadow-xs"
                : "border-[#E5DEC9] bg-transparent hover:bg-white/60"
            }`}
          >
            <Globe
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                visibility === "public" ? "text-[#B8924A]" : "text-[#6D675F]"
              }`}
            />
            <div>
              <p className="text-sm font-semibold text-[#121110]">Public Photo Display</p>
              <p className="mt-0.5 text-xs text-[#6D675F]">
                Visible to all visitors on <code className="text-[11px]">/gallery</code>.
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => setVisibility("private")}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
              visibility === "private"
                ? "border-[#B8924A] bg-white shadow-xs"
                : "border-[#E5DEC9] bg-transparent hover:bg-white/60"
            }`}
          >
            <Lock
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                visibility === "private" ? "text-[#B8924A]" : "text-[#6D675F]"
              }`}
            />
            <div>
              <p className="text-sm font-semibold text-[#121110]">Private Photo Display</p>
              <p className="mt-0.5 text-xs text-[#6D675F]">
                Protected on <code className="text-[11px]">/gallery?view=private</code> (Admin /
                Passcode only).
              </p>
            </div>
          </button>
        </div>

        {visibility === "private" && (
          <div className="mt-4 border-t border-[#E5DEC9] pt-4">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#121110]">
              <KeyRound className="h-3.5 w-3.5 text-[#B8924A]" />
              Create Password for Private Photos
            </label>
            <input
              type="password"
              value={privatePassword}
              disabled={uploading}
              onChange={(e) => setPrivatePassword(e.target.value)}
              placeholder="Set a password for visitors (min 4 chars, or leave blank to keep current)"
              className="mt-2 w-full rounded-xl border border-[#E5DEC9] bg-white px-4 py-2.5 text-sm text-[#121110] outline-none focus:border-[#B8924A] disabled:opacity-50"
            />
            <p className="mt-1 text-[11px] text-[#6D675F]">
              Visitors will enter this password on <code>/gallery?view=private</code> to view
              private photos.
            </p>
          </div>
        )}
      </div>

      {/* Bulk + Folder Selection Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (!uploading) handleFileSelect(e.dataTransfer.files, false);
        }}
        className={`mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          uploading
            ? "border-[#E5DEC9] bg-[#FAF8F5] opacity-60"
            : dragActive
              ? "border-[#B8924A] bg-[#F1ECE3]/60"
              : "border-[#C9A45C]/70 bg-[#FAF8F5] hover:border-[#B8924A] hover:bg-[#F1ECE3]/40"
        }`}
      >
        <Upload className="h-8 w-8 text-[#B8924A]" />
        <span className="mt-3 text-sm font-semibold text-[#121110]">
          {uploading
            ? `Uploading to ${visibility === "private" ? "Private" : "Public"} R2 Gallery...`
            : "Step 1: Select Bulk Images or a Folder (or drag & drop here)"}
        </span>
        <span className="mt-1 text-xs text-[#6D675F]">
          Supports large batches & folders • JPEG, PNG, WebP, or GIF • Max 10 MB per file
        </span>

        <input
          ref={bulkInputRef}
          type="file"
          multiple
          disabled={uploading}
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => handleFileSelect(e.target.files, false)}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          disabled={uploading}
          onChange={(e) => handleFileSelect(e.target.files, true)}
          className="hidden"
        />

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={uploading}
            onClick={() => bulkInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full border border-[#121110] bg-white px-5 py-2.5 text-xs font-semibold text-[#121110] transition hover:bg-[#F1ECE3] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Images className="h-4 w-4 text-[#B8924A]" />
            Select Bulk Images
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full border border-[#121110] bg-white px-5 py-2.5 text-xs font-semibold text-[#121110] transition hover:bg-[#F1ECE3] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FolderUp className="h-4 w-4 text-[#B8924A]" />
            Select Folder (Large Batch)
          </button>
        </div>
      </div>

      {/* Step 2: Staged Queue + Explicit Upload Button */}
      {stagedItems.length > 0 && !uploading && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C9A45C]/60 bg-[#FAF8F5] px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-[#121110]">
              {stagedItems.length} {stagedItems.length === 1 ? "image" : "images"} ready to upload
            </p>
            <p className="text-xs text-[#6D675F]">
              Destination:{" "}
              <strong>
                {visibility === "private" ? "Private Photo Display" : "Public Photo Display"}
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStagedItems([])}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] bg-white px-4 py-2 text-xs font-semibold text-[#6D675F] transition hover:text-[#121110]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
            <button
              type="button"
              onClick={handleStartUpload}
              className="inline-flex items-center gap-2 rounded-full bg-[#121110] px-6 py-2.5 text-xs font-semibold text-[#FAF8F5] transition hover:bg-[#272420]"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload {stagedItems.length} {stagedItems.length === 1 ? "Photo" : "Photos"}
            </button>
          </div>
        </div>
      )}

      {stagedItems.length === 0 && !uploading && (
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-[#121110] px-6 py-2.5 text-xs font-semibold text-[#FAF8F5] opacity-40"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Photos
          </button>
        </div>
      )}

      {progress && (
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#121110]">
            <span>
              Progress: {progress.done} / {progress.total} images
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
            Successfully uploaded {successCount} {successCount === 1 ? "image" : "images"} to{" "}
            <strong>{visibility === "private" ? "Private" : "Public"}</strong> Cloudflare R2
            gallery. {passwordSavedMsg}
          </span>
        </div>
      )}

      {skippedNonImages > 0 && !uploading && (
        <p className="mt-3 text-xs text-[#6D675F]">
          Skipped {skippedNonImages} non-image {skippedNonImages === 1 ? "file" : "files"} found in
          the selected folder.
        </p>
      )}

      {failedFiles.length > 0 && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>Failed Files ({failedFiles.length})</span>
          </div>
          <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs text-red-700">
            {failedFiles.map((f, idx) => (
              <li key={`${f.name}-${idx}`}>
                <strong>{f.name}:</strong> {f.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Manage & Delete Uploaded R2 Photos */}
      <div id="manage-r2-photos" className="mt-8 border-t border-[#E5DEC9] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#121110]">
              Manage Uploaded Photos
            </h3>
            <p className="text-xs text-[#6D675F]">
              View or delete uploaded Public and Private R2 gallery images.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {r2Images.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedKeys(
                      selectedKeys.size === r2Images.length
                        ? new Set()
                        : new Set(r2Images.map((img) => img.key))
                    )
                  }
                  className="rounded-full border border-[#E5DEC9] px-3 py-1.5 text-xs font-semibold text-[#121110] transition hover:border-[#B8924A]"
                >
                  {selectedKeys.size === r2Images.length ? "Deselect All" : "Select All"}
                </button>
                {selectedKeys.size > 0 && (
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={handleBulkDeleteR2}
                    className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {bulkDeleting ? "Deleting..." : `Delete Selected (${selectedKeys.size})`}
                  </button>
                )}
              </>
            )}
            <div className="inline-flex rounded-full border border-[#E5DEC9] bg-[#FAF8F5] p-1">
              <button
                type="button"
                onClick={() => setManageVisibility("public")}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  manageVisibility === "public"
                    ? "bg-[#121110] text-white"
                    : "text-[#6D675F] hover:text-[#121110]"
                }`}
              >
                Public
              </button>
              <button
                type="button"
                onClick={() => setManageVisibility("private")}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  manageVisibility === "private"
                    ? "bg-[#121110] text-white"
                    : "text-[#6D675F] hover:text-[#121110]"
                }`}
              >
                Private
              </button>
            </div>
            <button
              type="button"
              onClick={() => loadR2Images(manageVisibility)}
              disabled={loadingR2}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-3 py-1.5 text-xs font-semibold text-[#121110] transition hover:border-[#B8924A] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingR2 ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {loadingR2 ? (
          <p className="mt-6 text-center text-xs text-[#6D675F]">Loading photos...</p>
        ) : r2Images.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-[#E5DEC9] bg-[#FAF8F5] p-8 text-center text-xs text-[#6D675F]">
            No {manageVisibility} photos found in R2.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {r2Images.map((img) => {
              const checked = selectedKeys.has(img.key);
              return (
                <div
                  key={img.key}
                  className={`group relative overflow-hidden rounded-xl border bg-[#FAF8F5] transition ${
                    checked ? "border-red-500 ring-2 ring-red-200" : "border-[#E5DEC9]"
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.key}
                    loading="lazy"
                    onClick={() => toggleSelectKey(img.key)}
                    className="aspect-[4/3] w-full cursor-pointer object-cover"
                  />
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelectKey(img.key)}
                    aria-label={`Select ${img.key}`}
                    className="absolute left-2.5 top-2.5 h-4 w-4 cursor-pointer accent-red-600"
                  />
                  <button
                    type="button"
                    disabled={deletingKey === img.key || bulkDeleting}
                    onClick={() => handleDeleteR2Image(img.key)}
                    title="Delete photo"
                    className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-red-600/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    {deletingKey === img.key ? "Deleting..." : "Delete"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
