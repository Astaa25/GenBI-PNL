"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { EventItem, EventStatus } from "@/lib/types";
import { formatDateTimeId, getStatusLabel, slugify, sortEventsByProximity } from "@/lib/utils";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

export function EventsManager({ initialEvents }: { initialEvents: EventItem[] }) {
  const router = useRouter();
  const [events, setEvents] = useState(() => sortEventsByProximity(initialEvents));
  const [editing, setEditing] = useState<Partial<EventItem> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const openNew = () => {
    setError(null);
    setEditing({
      title: "",
      slug: "",
      description: "",
      eventDate: "2026-12-20T09:00:00+07:00",
      endDate: "",
      location: "Politeknik Negeri Lhokseumawe",
      category: "Kegiatan",
      status: "upcoming",
      registrationUrl: "/rekrutmen",
      isHighlight: false,
      isPublished: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/events", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug || slugify(editing.title || "agenda"),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan agenda.");
        return;
      }
      const saved = json.data as EventItem;
      const isEdit = Boolean(editing.id);
      setEvents((prev) =>
        sortEventsByProximity(
          prev.some((ev) => ev.id === saved.id)
            ? prev.map((ev) => (ev.id === saved.id ? saved : ev))
            : [saved, ...prev]
        )
      );
      setEditing(null);
      setToast({
        type: "ok",
        text: isEdit ? `Agenda "${saved.title}" berhasil diperbarui.` : `Agenda "${saved.title}" berhasil ditambahkan.`,
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/events?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
        setToast({ type: "ok", text: `Agenda "${deleteTarget.title}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        const json = await res.json().catch(() => ({}));
        setToast({ type: "err", text: json.error || "Gagal menghapus agenda." });
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          Tambah Agenda
        </button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        title={editing?.id ? `Sunting Agenda: ${editing.title ?? ""}` : "Tambah Agenda Baru"}
        subtitle={editing?.id ? "Perbarui jadwal, lokasi, dan detail agenda." : "Tambahkan agenda kegiatan baru ke kalender website."}
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-2xl"
      >
        {editing && (
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Judul Agenda"
              value={editing.title || ""}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  title: e.target.value,
                  slug: editing.id ? editing.slug : slugify(e.target.value),
                })
              }
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Lokasi"
              value={editing.location || ""}
              onChange={(e) => setEditing({ ...editing, location: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Waktu Mulai *
              </label>
              <input
                type="datetime-local"
                required
                value={editing.eventDate ? editing.eventDate.slice(0, 16) : ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    eventDate: e.target.value ? new Date(e.target.value).toISOString() : "",
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Waktu Selesai (Opsional)
              </label>
              <input
                type="datetime-local"
                value={editing.endDate ? editing.endDate.slice(0, 16) : ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    endDate: e.target.value ? new Date(e.target.value).toISOString() : "",
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <select
              value={editing.status || "upcoming"}
              onChange={(e) =>
                setEditing({ ...editing, status: e.target.value as EventStatus })
              }
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="upcoming">Akan Datang</option>
              <option value="completed">Selesai</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
            <input
              type="text"
              placeholder="Kategori (misal Rekrutmen, Pendidikan)"
              value={editing.category || ""}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="Tautan Pendaftaran (opsional)"
              value={editing.registrationUrl || ""}
              onChange={(e) => setEditing({ ...editing, registrationUrl: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <textarea
            rows={3}
            required
            placeholder="Deskripsi agenda"
            value={editing.description || ""}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A1F4D]">
              <input
                type="checkbox"
                checked={Boolean(editing.isHighlight)}
                onChange={(e) => setEditing({ ...editing, isHighlight: e.target.checked })}
              />
              Jadikan Sorotan Hitung Mundur Beranda
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editing.id ? "Simpan Perubahan" : "Simpan Agenda"}
              </button>
            </div>
          </div>
        </form>
        )}
      </AdminModal>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-[#F1F5FB] px-2.5 py-0.5 font-bold text-[#0B4FA3]">
                  {getStatusLabel(ev.status)}
                </span>
                {ev.isHighlight && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800">
                    Sorotan Beranda
                  </span>
                )}
              </div>
              <h3 className="mt-2 font-heading text-base font-bold text-[#0A1F4D] line-clamp-2">
                {ev.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {formatDateTimeId(ev.eventDate)} • {ev.location}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setEditing(ev);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-3 py-1.5 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(ev)}
                aria-label="Hapus agenda"
                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Agenda"
        message={`Agenda "${deleteTarget?.title ?? ""}" akan dihapus secara permanen dari jadwal kegiatan website.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

