"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, Copy, Loader2, Trash2, Upload } from "lucide-react";
import type { MediaAsset } from "@/lib/types";

export function MediaManager({
  initialAssets,
}: {
  initialAssets: MediaAsset[];
}) {
  const router = useRouter();
  const [assets, setAssets] = useState(initialAssets);
  const [uploading, setUploading] = useState(false);
  const [altText, setAltText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("altText", altText || file.name);
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah berkas.");
        return;
      }
      setAssets((prev) => [json.data as MediaAsset, ...prev]);
      setAltText("");
      router.refresh();
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const copyUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Hapus catatan media ini?")) return;
    const res = await fetch(`/api/admin/media?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAssets((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
          Unggah Gambar Baru (PNG, JPG, WebP, AVIF, SVG • Maks. 5 MB)
        </h2>
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Teks alternatif / keterangan foto (opsional)"
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white">
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mengunggah...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Pilih & Unggah Gambar
              </>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-sm"
          >
            <div className="relative aspect-[16/10] bg-[#F1F5FB]">
              <Image
                src={asset.fileUrl}
                alt={asset.altText || asset.fileName}
                fill
                className="object-contain p-2"
              />
            </div>
            <div className="p-4 space-y-2">
              <p className="font-heading text-sm font-bold text-[#0A1F4D] truncate">
                {asset.fileName}
              </p>
              <p className="text-[11px] font-mono text-slate-500 truncate">
                {asset.fileUrl}
              </p>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => copyUrl(asset.id, asset.fileUrl)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1F5FB] px-3 py-1.5 text-xs font-semibold text-[#0B4FA3]"
                >
                  {copiedId === asset.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin URL
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(asset.id)}
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

