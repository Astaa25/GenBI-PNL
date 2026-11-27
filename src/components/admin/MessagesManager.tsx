"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Check, Download, MailOpen, Trash2 } from "lucide-react";
import type { MessageItem, MessageStatus } from "@/lib/types";
import { formatDateTimeId, getStatusLabel } from "@/lib/utils";

export function MessagesManager({ initialMessages }: { initialMessages: MessageItem[] }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [filter, setFilter] = useState<"all" | MessageStatus>("all");

  const updateStatus = async (id: string, status: MessageStatus) => {
    const res = await fetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      router.refresh();
    }
  };

  const deleteMessage = async (id: string) => {
    if (!window.confirm("Hapus pesan ini secara permanen?")) return;
    const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      router.refresh();
    }
  };

  const filtered =
    filter === "all" ? messages : messages.filter((m) => m.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(["all", "unread", "read", "archived"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                filter === status
                  ? "bg-[#0B4FA3] text-white"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              {status === "all" ? "Semua" : getStatusLabel(status)}
            </button>
          ))}
        </div>

        <a
          href="/api/admin/messages?export=csv"
          className="inline-flex items-center gap-2 rounded-full bg-[#0A1F4D] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B4FA3] transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          Ekspor CSV
        </a>
      </div>

      <div className="space-y-4">
        {filtered.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-3xl bg-white p-6 border shadow-sm space-y-3 ${
              msg.status === "unread" ? "border-[#3B82F6] ring-1 ring-[#3B82F6]/20" : "border-slate-200/80"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]">
                  {msg.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    msg.status === "unread"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {getStatusLabel(msg.status)}
                </span>
              </div>
              <span className="text-xs text-slate-400">
                {formatDateTimeId(msg.createdAt)}
              </span>
            </div>

            <div>
              <h3 className="font-heading text-lg font-bold text-[#0A1F4D]">
                {msg.subject}
              </h3>
              <p className="text-xs text-slate-500">
                Dari <strong>{msg.senderName}</strong> ({msg.senderEmail})
                {msg.senderAffiliation ? ` • ${msg.senderAffiliation}` : ""}
              </p>
            </div>

            <p className="rounded-2xl bg-[#F1F5FB]/60 p-4 text-sm text-slate-700 leading-relaxed">
              {msg.message}
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {msg.status !== "read" && (
                <button
                  type="button"
                  onClick={() => updateStatus(msg.id, "read")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <Check className="h-3.5 w-3.5" />
                  Tandai Dibaca
                </button>
              )}
              {msg.status !== "unread" && (
                <button
                  type="button"
                  onClick={() => updateStatus(msg.id, "unread")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  <MailOpen className="h-3.5 w-3.5" />
                  Tandai Belum Dibaca
                </button>
              )}
              {msg.status !== "archived" && (
                <button
                  type="button"
                  onClick={() => updateStatus(msg.id, "archived")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  <Archive className="h-3.5 w-3.5" />
                  Arsipkan
                </button>
              )}
              <button
                type="button"
                onClick={() => deleteMessage(msg.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

