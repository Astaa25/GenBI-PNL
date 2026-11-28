import crypto from "node:crypto";
import { readLocalDatabase, writeLocalDatabase } from "@/lib/cms/local-store";
import type { FormItem, FormResponse } from "@/lib/types";

let formSubmitQueue: Promise<unknown> = Promise.resolve();

/**
 * Menjalankan operasi penulisan respons formulir secara berurutan (atomik dalam proses)
 * sehingga permintaan bersamaan tidak dapat melewati batas maksimal responden.
 */
export function runFormAtomic<T>(task: () => Promise<T>): Promise<T> {
  const next = formSubmitQueue.then(task, task);
  formSubmitQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export interface FormAvailability {
  open: boolean;
  reason?: "inactive" | "closed_manual" | "deadline_passed" | "limit_reached";
  message?: string;
  currentCount: number;
  maxResponses?: number;
}

export function evaluateFormAvailability(
  form: FormItem,
  responses: FormResponse[]
): FormAvailability {
  const currentCount = responses.filter((r) => r.formId === form.id).length;

  if (!form.isActive) {
    return {
      open: false,
      reason: "inactive",
      message: "Formulir ini belum dipublikasikan atau sedang tidak aktif.",
      currentCount,
      maxResponses: form.enableResponseLimit ? form.maxResponses : undefined,
    };
  }

  if (!form.acceptingResponses) {
    return {
      open: false,
      reason: "closed_manual",
      message:
        form.closedMessage?.trim() ||
        "Formulir ini sudah ditutup oleh pengurus dan tidak lagi menerima jawaban.",
      currentCount,
      maxResponses: form.enableResponseLimit ? form.maxResponses : undefined,
    };
  }

  if (form.enableDeadline && form.closeAt) {
    const closeTime = new Date(form.closeAt).getTime();
    if (!Number.isNaN(closeTime) && Date.now() >= closeTime) {
      return {
        open: false,
        reason: "deadline_passed",
        message:
          form.closedMessage?.trim() ||
          "Batas waktu pengisian formulir ini telah berakhir.",
        currentCount,
        maxResponses: form.enableResponseLimit ? form.maxResponses : undefined,
      };
    }
  }

  if (
    form.enableResponseLimit &&
    typeof form.maxResponses === "number" &&
    form.maxResponses > 0 &&
    currentCount >= form.maxResponses
  ) {
    return {
      open: false,
      reason: "limit_reached",
      message:
        form.closedMessage?.trim() ||
        `Kuota pengisian formulir telah penuh (${currentCount}/${form.maxResponses} responden).`,
      currentCount,
      maxResponses: form.maxResponses,
    };
  }

  return {
    open: true,
    currentCount,
    maxResponses: form.enableResponseLimit ? form.maxResponses : undefined,
  };
}

export async function getPublicFormsWithCounts(): Promise<
  Array<{ form: FormItem; availability: FormAvailability }>
> {
  const db = await readLocalDatabase();
  const forms = (db.forms ?? []).filter((f) => f.isActive);
  const responses = db.formResponses ?? [];
  return forms.map((form) => {
    const { spreadsheetUrl: _s, ...safeForm } = form;
    void _s;
    return {
      form: safeForm,
      availability: evaluateFormAvailability(form, responses),
    };
  });
}

export async function submitFormResponseAtomic(input: {
  formId: string;
  answers: Record<string, string | string[]>;
  submitterName?: string;
  submitterEmail?: string;
  emailVerified?: boolean;
  copyRequested?: boolean;
}): Promise<
  | { ok: true; response: FormResponse; form: FormItem; availability: FormAvailability }
  | { ok: false; status: number; error: string }
> {
  return runFormAtomic(async () => {
    const db = await readLocalDatabase();
    const form = (db.forms ?? []).find((f) => f.id === input.formId);
    if (!form) {
      return { ok: false, status: 404, error: "Formulir tidak ditemukan." };
    }

    const responses = db.formResponses ?? [];
    const availability = evaluateFormAvailability(form, responses);
    if (!availability.open) {
      return {
        ok: false,
        status: 403,
        error: availability.message || "Formulir tidak menerima respons baru.",
      };
    }

    const emailMode = form.emailCollectionMode ?? "none";
    const email = input.submitterEmail?.trim() || "";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (emailMode === "input") {
      if (!email || !emailRegex.test(email)) {
        return {
          ok: false,
          status: 400,
          error: "Alamat email yang valid wajib diisi.",
        };
      }
    } else if (emailMode === "google_verified") {
      if (!input.emailVerified || !email || !emailRegex.test(email)) {
        return {
          ok: false,
          status: 403,
          error: "Formulir ini mewajibkan verifikasi email melalui Akun Google terlebih dahulu.",
        };
      }
    } else if (email && !emailRegex.test(email)) {
      return {
        ok: false,
        status: 400,
        error: "Format email tidak valid.",
      };
    }

    // Validasi pertanyaan wajib di backend
    for (const field of form.fields) {
      if (field.type === "section_header" || !field.required) continue;
      const val = input.answers[field.id];
      const isEmpty = Array.isArray(val) ? val.length === 0 : String(val ?? "").trim() === "";
      if (isEmpty) {
        return {
          ok: false,
          status: 400,
          error: `Pertanyaan "${field.label}" wajib diisi.`,
        };
      }
    }

    const newResponse: FormResponse = {
      id: `resp-${crypto.randomUUID()}`,
      formId: form.id,
      answers: input.answers,
      submitterName: input.submitterName?.trim() || undefined,
      submitterEmail: email || undefined,
      emailVerified: emailMode === "google_verified" ? true : false,
      copyRequested: Boolean(input.copyRequested),
      copySent: false,
      submittedAt: new Date().toISOString(),
    };

    db.formResponses = [...responses, newResponse];
    await writeLocalDatabase(db);

    const updatedAvailability = evaluateFormAvailability(form, db.formResponses);
    return {
      ok: true,
      response: newResponse,
      form,
      availability: updatedAvailability,
    };
  });
}

export async function sendResponseCopyEmail(
  form: FormItem,
  response: FormResponse
): Promise<boolean> {
  if (!response.submitterEmail) return false;
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "GenBI PNL <no-reply@genbipnl.my.id>";
  if (!resendApiKey) return false;

  const lines = form.fields
    .filter((f) => f.type !== "section_header")
    .map((f) => {
      const val = response.answers[f.id];
      const textVal = Array.isArray(val)
        ? val.map((id) => f.options?.find((o) => o.id === id)?.label ?? id).join(", ")
        : f.options && typeof val === "string"
          ? f.options.find((o) => o.id === val)?.label ?? val
          : String(val ?? "-");
      return `<li><strong>${f.label}:</strong> ${textVal}</li>`;
    })
    .join("");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [response.submitterEmail],
        subject: `Salinan Jawaban: ${form.title}`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto">
            <h2 style="color:#0A1F4D">${form.title}</h2>
            <p>Terima kasih telah mengisi formulir. Berikut adalah salinan jawaban Anda:</p>
            <ul>${lines}</ul>
            <p style="font-size:12px;color:#64748b">Dikirim otomatis oleh GenBI Komisariat PNL.</p>
          </div>
        `,
      }),
    });
    if (!res.ok) return false;

    await runFormAtomic(async () => {
      const db = await readLocalDatabase();
      const idx = (db.formResponses ?? []).findIndex((r) => r.id === response.id);
      if (idx !== -1) {
        db.formResponses[idx] = { ...db.formResponses[idx], copySent: true };
        await writeLocalDatabase(db);
      }
    });
    return true;
  } catch {
    return false;
  }
}

