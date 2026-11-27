"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import type { AdminProfile, AdminRole } from "@/lib/types";
import { getRoleLabel } from "@/lib/utils";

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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      setProfiles((prev) => [...prev, json.data as AdminProfile]);
      setCreating(false);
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
      router.refresh();
    } else {
      const json = await res.json().catch(() => ({}));
      setError(json.error || "Gagal memperbarui akun admin.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Hapus akun admin ini?")) return;
    setError(null);
    const res = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    } else {
      const json = await res.json().catch(() => ({}));
      setError(json.error || "Gagal menghapus akun admin.");
    }
  };

  return (
    <div className="space-y-6">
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
            setCreating((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-4 py-2 text-xs font-bold text-white shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Akun Admin
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl bg-white p-6 border border-[#0B4FA3]/20 shadow-lg space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-heading text-base font-bold text-[#0A1F4D]">
              Akun Admin Baru (BPH / Pubsos)
            </h2>
            <button type="button" onClick={() => setCreating(false)}>
              <X className="h-5 w-5 text-slate-400" />
            </button>
          </div>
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
          <div className="flex justify-end">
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
      )}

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
                        onClick={() => handleDelete(p.id)}
                        className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                        title="Hapus akun admin"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

