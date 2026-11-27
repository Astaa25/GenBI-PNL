"use client";

import { useState } from "react";
import Image from "next/image";
import { Info, Loader2, Plus, Star, Trash2, Upload } from "lucide-react";
import type { GalleryPhoto } from "@/lib/types";

async function uploadMediaFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("altText", file.name);
  const res = await fetch("/api/admin/media", {
    method: "POST",
    body: formData,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Gagal mengunggah gambar.");
  }
  return json.data.fileUrl as string;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "/images/covers/genbi-mengajar.svg",
  recommendedSize = "1280 × 720 px (Lanskap 16:9) • PNG, JPG, WebP, SVG • Maks. 5 MB",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  recommendedSize?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actualDims, setActualDims] = useState<{ src: string; w: number; h: number } | null>(
    null
  );

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await uploadMediaFile(file);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-bold uppercase text-[#0A1F4D]">
          {label}
        </label>
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-[#0B4FA3]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4FA3]">
          <Info className="h-3 w-3 shrink-0" />
          Ukuran ideal: {recommendedSize}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
        />
        <label className="tap-scale inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F1F5FB] border border-[#0B4FA3]/20 px-4 py-2.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100 shrink-0">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Mengunggah...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              Upload Foto
            </>
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
            onChange={handleFile}
            disabled={uploading}
            className="hidden"
          />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setActualDims(null);
            }}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus
          </button>
        )}
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}
      {value && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative h-28 w-44 overflow-hidden rounded-xl border border-slate-200 bg-[#F1F5FB]">
            <Image
              src={value}
              alt={label}
              fill
              unoptimized
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                  setActualDims({
                    src: value,
                    w: img.naturalWidth,
                    h: img.naturalHeight,
                  });
                }
              }}
              className="object-contain p-1.5"
            />
          </div>
          {actualDims && actualDims.src === value && (
            <p className="text-[11px] font-semibold text-slate-600">
              Dimensi gambar terpasang:{" "}
              <span className="text-[#0B4FA3] font-bold">
                {actualDims.w} × {actualDims.h} px
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function MultiImageUploadField({
  photos,
  coverUrl,
  onChange,
  onSetCover,
  recommendedSize = "1280 × 800 px (Lanskap 16:10, min. lebar 1000 px) • Maks. 5 MB/foto",
}: {
  photos: GalleryPhoto[];
  coverUrl: string;
  onChange: (next: GalleryPhoto[]) => void;
  onSetCover: (url: string) => void;
  recommendedSize?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState("");

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded: GalleryPhoto[] = [];
      for (const file of Array.from(fileList)) {
        const url = await uploadMediaFile(file);
        uploaded.push({
          id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url,
          caption: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
          mediaType: "image",
        });
      }
      const next = [...photos, ...uploaded];
      onChange(next);
      if (!coverUrl && uploaded[0]) {
        onSetCover(uploaded[0].url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload foto gagal.");
    } finally {
      setUploading(false);
    }
  };

  const addManualPhoto = () => {
    const clean = manualUrl.trim();
    if (!clean) return;
    const item: GalleryPhoto = {
      id: `ph-${Date.now()}`,
      url: clean,
      caption: "",
      mediaType: "image",
    };
    onChange([...photos, item]);
    if (!coverUrl) onSetCover(clean);
    setManualUrl("");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#0B4FA3]/15 bg-[#F1F5FB]/60 p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-sm font-bold text-[#0A1F4D]">
            Foto-Foto Dokumentasi di Dalam Album ({photos.length} Foto)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Ukuran ideal: <strong className="text-[#0B4FA3]">{recommendedSize}</strong>
          </p>
        </div>

        <label className="tap-scale inline-flex cursor-pointer items-center justify-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white shrink-0">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Mengunggah...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              Upload Banyak Foto
            </>
          )}
          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
            onChange={(e) => handleFiles(e.target.files)}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="Atau tempel URL foto (/images/... atau https://...)"
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-[#3B82F6]"
        />
        <button
          type="button"
          onClick={addManualPhoto}
          className="tap-scale inline-flex items-center justify-center gap-1 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs font-bold text-[#0A1F4D] hover:bg-blue-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah URL
        </button>
      </div>

      {photos.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, index) => {
            const isCover = photo.url === coverUrl;
            return (
              <div
                key={photo.id}
                className="rounded-2xl bg-white p-3 border border-slate-200/80 shadow-sm space-y-2"
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#0A1F4D]">
                  <Image
                    src={photo.url}
                    alt={photo.caption || `Foto ${index + 1}`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  {isCover && (
                    <span className="absolute top-2 left-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-[#0A1F4D]">
                      Cover Album
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={photo.caption}
                  onChange={(e) => {
                    const next = [...photos];
                    next[index] = { ...photo, caption: e.target.value };
                    onChange(next);
                  }}
                  placeholder="Keterangan foto..."
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSetCover(photo.url)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1 text-[11px] font-semibold text-[#0B4FA3] hover:bg-blue-100"
                  >
                    <Star className="h-3 w-3" />
                    {isCover ? "Cover Aktif" : "Jadikan Cover"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = photos.filter((p) => p.id !== photo.id);
                      onChange(next);
                      if (isCover && next[0]) onSetCover(next[0].url);
                    }}
                    className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                    title="Hapus foto dari album"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
