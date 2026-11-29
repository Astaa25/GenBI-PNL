"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import {
  combineWibDateAndTime,
  extractWibDateAndTime,
  normalizeTimeInput,
} from "@/lib/time";

export function TimeInput24({
  value,
  onChange,
  required = false,
  placeholder = "07:30",
  className = "",
}: {
  value: string;
  onChange: (normalized: string) => void;
  required?: boolean;
  placeholder?: string;
  className?: string;
}) {
  // localText != null saat fokus (sedang mengetik), null saat blur (tampilkan dari prop)
  const [localText, setLocalText] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  // Nilai yang ditampilkan: gunakan localText saat fokus, tampilkan normalized prop saat blur
  const displayValue =
    localText !== null
      ? localText
      : (normalizeTimeInput(value || "") ?? value ?? "");

  const commitValue = (raw: string) => {
    if (!raw.trim()) {
      setLocalText(null);
      setInvalid(false);
      onChange("");
      return;
    }
    const norm = normalizeTimeInput(raw);
    if (norm === null) {
      setInvalid(true);
      return;
    }
    setLocalText(null);
    setInvalid(false);
    onChange(norm);
  };

  return (
    <div className="space-y-1">
      <div className="relative">
        <Clock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          inputMode="numeric"
          required={required}
          value={displayValue}
          placeholder={placeholder}
          onFocus={() => {
            if (localText === null) {
              const norm = normalizeTimeInput(value || "") ?? value ?? "";
              setLocalText(norm);
              setInvalid(false);
            }
          }}
          onChange={(e) => {
            const val = e.target.value;
            setLocalText(val);
            if (invalid) setInvalid(false);
            // Sinkronkan ke parent jika sudah dalam format HH:mm atau HH.mm
            if (/^\d{2}[.:]\d{2}$/.test(val.trim())) {
              const norm = normalizeTimeInput(val);
              if (norm) onChange(norm);
            } else if (!val.trim()) {
              onChange("");
            }
          }}
          onBlur={() => commitValue(localText ?? "")}
          className={`w-full rounded-xl border pl-8 pr-3 py-2 text-sm outline-none transition-colors ${
            invalid
              ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
              : "border-slate-200 bg-white focus:border-[#3B82F6]"
          } ${className}`}
        />
      </div>
      {invalid && (
        <p className="text-[11px] font-medium text-rose-600">
          Format jam tidak valid. Gunakan format 24 jam, misal 07:30 atau 07.30.
        </p>
      )}
    </div>
  );
}

export function DateTimeWibField({
  value,
  onChange,
  required = false,
  defaultTime = "07:30",
}: {
  value?: string;
  onChange: (nextIso: string) => void;
  required?: boolean;
  defaultTime?: string;
}) {
  const { date, time } = extractWibDateAndTime(value);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
      <div className="sm:col-span-3">
        <input
          type="date"
          required={required}
          value={date}
          onChange={(e) => {
            const nextDate = e.target.value;
            if (!nextDate) {
              onChange("");
              return;
            }
            onChange(combineWibDateAndTime(nextDate, time || defaultTime));
          }}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#3B82F6]"
        />
      </div>
      <div className="sm:col-span-2">
        <TimeInput24
          required={required && Boolean(date)}
          value={time || (date ? defaultTime : "")}
          placeholder="07:30"
          onChange={(nextTime) => {
            if (!date) return;
            onChange(combineWibDateAndTime(date, nextTime || "00:00"));
          }}
        />
      </div>
    </div>
  );
}

