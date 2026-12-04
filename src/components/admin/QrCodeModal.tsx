"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Maximize2, Minimize2, QrCode, X } from "lucide-react";

export function QrCodeModal({
  open,
  title,
  subtitle,
  code,
  url,
  onClose,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  code: string;
  url: string;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !url) return;
    let active = true;
    QRCode.toDataURL(url, {
      width: 720,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0A1F4D",
        light: "#FFFFFF",
      },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [open, url]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (fullscreen) setFullscreen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, fullscreen, onClose]);

  if (!open) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // abaikan
    }
  };

  const downloadPng = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `QR-${code || "GenBI-PNL"}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`QR Code ${title}`}
      onClick={() => (fullscreen ? setFullscreen(false) : onClose())}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0A1F4D]/80 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col items-center justify-center rounded-3xl bg-white shadow-2xl border border-[#0B4FA3]/20 text-center transition-all ${
          fullscreen
            ? "w-full h-full max-w-none p-6 sm:p-10"
            : "w-full max-w-md p-6 sm:p-8"
        }`}
      >
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFullscreen((prev) => !prev)}
            title={fullscreen ? "Keluar Layar Penuh" : "Mode Proyektor / Layar Penuh"}
            aria-label={fullscreen ? "Keluar Layar Penuh" : "Mode Proyektor"}
            className="rounded-full bg-[#F1F5FB] p-2.5 text-[#0B4FA3] hover:bg-blue-100 transition-colors"
          >
            {fullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setFullscreen(false);
              onClose();
            }}
            aria-label="Tutup QR Code"
            className="rounded-full bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3] mb-3">
          <QrCode className="h-3.5 w-3.5" />
          Pindai QR Code
        </span>

        <h2
          className={`font-heading font-extrabold text-[#0A1F4D] max-w-xl ${
            fullscreen ? "text-2xl sm:text-4xl" : "text-lg sm:text-xl"
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-lg">
            {subtitle}
          </p>
        )}

        <div
          className={`my-5 rounded-3xl border-2 border-[#0B4FA3]/15 bg-white p-4 shadow-inner flex items-center justify-center ${
            fullscreen ? "w-72 h-72 sm:w-[420px] sm:h-[420px]" : "w-60 h-60"
          }`}
        >
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`QR Code untuk ${title}`}
              className="h-full w-full object-contain rounded-xl"
            />
          ) : (
            <div className="h-full w-full animate-pulse rounded-2xl bg-slate-100" />
          )}
        </div>

        <div className="mb-4 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Kode Sesi
          </p>
          <p
            className={`font-mono font-extrabold tracking-widest text-[#0B4FA3] ${
              fullscreen ? "text-2xl sm:text-4xl" : "text-lg sm:text-xl"
            }`}
          >
            {code}
          </p>
          <p className="text-xs text-slate-500 break-all max-w-md mx-auto">
            {url}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-2 rounded-full bg-[#F1F5FB] px-4 py-2.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Tersalin!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Salin Link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={downloadPng}
            disabled={!dataUrl}
            className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh PNG
          </button>
        </div>
      </div>
    </div>
  );
}

