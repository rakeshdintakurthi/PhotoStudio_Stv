"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";

export function PrivateGalleryGate() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/private-gallery/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Invalid passcode.");
        return;
      }
      router.refresh();
    } catch {
      setError("Failed to verify passcode. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#132247] text-white">
        <Lock className="h-5 w-5" />
      </div>
      <h2 className="font-editorial mt-4 text-2xl font-semibold text-[#132247]">
        Private Photo Display
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Enter the studio private gallery passcode or sign in as Studio Admin to view private
        photographs.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3 text-left">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter private passcode"
          required
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#132247] outline-none focus:border-[#132247]"
        />
        {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#132247] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1e3368] disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Unlock Private Photos"}
        </button>
      </form>

      <div className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-500">
        Studio owner?{" "}
        <Link href="/admin" className="font-semibold text-[#C81E2B] hover:underline">
          Sign in to Admin Dashboard
        </Link>
      </div>
    </div>
  );
}
