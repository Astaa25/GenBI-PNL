"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { AdminProfile, AdminRole } from "@/lib/types";
import { getRoleLabel } from "@/lib/utils";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

export function UsersManager({
  initialProfiles,
  currentAdminId,
  isSupabase = false,
}: {
  initialProfiles: AdminProfile[];
  currentAdminId: string;
  isSupabase?: boolean;
}) {
  const router = useRouter();
  const [profiles, setProfiles] = useState(initialProfiles);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [form, setForm] = useState({
    id: "",
    fullName: "",
    email: "",
    role: "editor" as AdminRole,
    divisionLabel: "Publikasi dan Sosialisasi",
    password: "",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menambahkan akun admin.");
        return;
      }
      const created = json.data as AdminProfile;
      setProfiles((prev) => [...prev, created]);
      setCreating(false);
      setToast({ type: "ok", text: `Akun admin "${created.fullName}" berhasil ditambahkan.` });
      setForm({
        id: "",
        fullName: "",
        email: "",
        role: "editor",
        divisionLabel: "Publikasi dan Sosialisasi",
        password: "",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (id: string, role: AdminRole, isActive: boolean) => {
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role, isActive }),
    });
    if (res.ok) {
      setProfiles((prev) =>
        prev.map((p) => (p.id === id ? { ...p, role, isActive } : p))
      );
      setToast({ type: "ok", text: "Peran / status akun admin berhasil diperbarui." });
      router.refresh();
    } else {
      const json = await res.json().catch(() => ({}));
      setToast({ type: "err", text: json.error || "Gagal memperbarui akun admin." });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProfiles((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setToast({ type: "ok", text: `Akun admin "${deleteTarget.fullName}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        const json = await res.json().catch(() => ({}));
        setToast({ type: "err", text: json.error || "Gagal menghapus akun admin." });
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-blue-50 border border-blue-200 p-4 text-xs text-[#0A1F4D]">
        <span>
          <strong>Hak Akses BPH &amp; Pubsos:</strong>{" "}
          {isSupabase
            ? "Di mode Supabase, buat user di Supabase Auth lalu tambahkan profilnya di sini menggunakan User UID."
            : "Super Admin (BPH) dapat menambah akun admin baru untuk BPH maupun Divisi Pubsos secara langsung."}
        </span>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setCreating(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-4 py-2 text-xs font-bold text-white shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Akun Admin
        </button>
      </div>

      <AdminModal
        open={creating}
        title="Tambah Akun Admin Baru"
        subtitle="Tambahkan pengurus BPH atau Editor Pubsos yang dapat mengakses dashboard CMS."
        onClose={() => setCreating(false)}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Nama Lengkap Pengurus"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email Login Admin (misal abrar@genbi-pnl.org)"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <select
              value={form.role}
              onChange={(e) => {
                const nextRole = e.target.value as AdminRole;
                setForm({
                  ...form,
                  role: nextRole,
                  divisionLabel: nextRole === "super_admin" ? "BPH" : "Publikasi dan Sosialisasi",
                });
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="super_admin">{getRoleLabel("super_admin")}</option>
              <option value="editor">{getRoleLabel("editor")}</option>
            </select>
            <input
              type="text"
              placeholder="Label Bagian (misal BPH / Pubsos)"
              value={form.divisionLabel}
              onChange={(e) => setForm({ ...form, divisionLabel: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            {isSupabase ? (
              <input
                type="text"
                required
                placeholder="Supabase Auth User UID"
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono"
              />
            ) : (
              <input
                type="password"
                required
                minLength={6}
                placeholder="Kata Sandi Login (min. 6 karakter)"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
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
              Simpan Akun Admin
            </button>
          </div>
        </form>
      </AdminModal>

      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1F5FB] text-xs font-bold uppercase text-[#0A1F4D]">
              <tr>
                <th className="px-5 py-3.5">Pengurus</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Peran</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-4 font-bold text-[#0A1F4D]">
                    {p.fullName}
                    {p.id === currentAdminId && (
                      <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] text-blue-800">
                        Anda
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600">{p.email}</td>
                  <td className="px-5 py-4">
                    <select
                      value={p.role}
                      disabled={p.id === currentAdminId}
                      onChange={(e) =>
                        handleUpdate(p.id, e.target.value as AdminRole, p.isActive)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <option value="super_admin">{getRoleLabel("super_admin")}</option>
                      <option value="editor">{getRoleLabel("editor")}</option>
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={p.isActive}
                        disabled={p.id === currentAdminId}
                        onChange={(e) => handleUpdate(p.id, p.role, e.target.checked)}
                      />
                      {p.isActive ? "Aktif" : "Nonaktif"}
                    </label>
                  </td>
                  <td className="px-5 py-4 text-right">
                    {p.id !== currentAdminId && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        title="Hapus akun admin"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Hapus</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Akun Admin"
        message={`Akun admin "${deleteTarget?.fullName ?? ""}" (${deleteTarget?.email ?? ""}) akan dihapus dan tidak dapat mengakses panel admin lagi.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

