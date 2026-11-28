import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { readLocalDatabase } from "@/lib/cms/local-store";

function extractSpreadsheetId(url: string): string | null {
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

async function getGoogleAccessToken(clientEmail: string, privateKey: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );
  const signInput = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signInput);
  const signature = signer.sign(privateKey.replace(/\\n/g, "\n")).toString("base64url");
  const jwt = `${signInput}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error("Gagal memperoleh akses token Google OAuth2.");
  }
  const tokenJson = (await tokenRes.json()) as { access_token: string };
  return tokenJson.access_token;
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const { formId } = (await request.json()) as { formId?: string };
    if (!formId) {
      return NextResponse.json({ error: "formId wajib disertakan." }, { status: 400 });
    }

    const db = await readLocalDatabase();
    const form = (db.forms ?? []).find((f) => f.id === formId);
    if (!form) {
      return NextResponse.json({ error: "Formulir tidak ditemukan." }, { status: 404 });
    }
    if (!form.spreadsheetUrl) {
      return NextResponse.json({ error: "URL Google Sheets belum diisi pada formulir ini." }, { status: 400 });
    }
    const spreadsheetId = extractSpreadsheetId(form.spreadsheetUrl);
    if (!spreadsheetId) {
      return NextResponse.json({ error: "URL Google Sheets tidak valid." }, { status: 400 });
    }

    const clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
    const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;
    if (!clientEmail || !privateKey) {
      return NextResponse.json(
        {
          error:
            "Kredensial Google Service Account (GOOGLE_SHEETS_CLIENT_EMAIL & GOOGLE_SHEETS_PRIVATE_KEY) belum diatur di environment server.",
          needsSetup: true,
        },
        { status: 501 }
      );
    }

    const accessToken = await getGoogleAccessToken(clientEmail, privateKey);
    const questions = form.fields.filter((f) => f.type !== "section_header");
    const responses = (db.formResponses ?? []).filter((r) => r.formId === form.id);

    const headers = [
      "Waktu Kirim",
      "Nama Pengirim",
      "Email Pengirim",
      ...questions.map((q) => q.label),
    ];

    const rows = responses.map((r) => [
      r.submittedAt,
      r.submitterName ?? "",
      r.submitterEmail ?? "",
      ...questions.map((q) => {
        const val = r.answers[q.id];
        if (Array.isArray(val)) {
          return val
            .map((optId) => q.options?.find((o) => o.id === optId)?.label ?? optId)
            .join(", ");
        }
        if (q.options && typeof val === "string") {
          return q.options.find((o) => o.id === val)?.label ?? val;
        }
        return String(val ?? "");
      }),
    ]);

    const updateRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:clear`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!updateRes.ok) {
      return NextResponse.json(
        { error: "Gagal mengakses Google Sheets. Pastikan email service account telah diberi akses Editor pada sheet tersebut." },
        { status: 502 }
      );
    }

    const writeRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1?valueInputOption=USER_ENTERED`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ values: [headers, ...rows] }),
      }
    );

    if (!writeRes.ok) {
      return NextResponse.json({ error: "Gagal menulis data respons ke Google Sheets." }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      syncedCount: responses.length,
      message: `${responses.length} respons berhasil disinkronkan ke Google Sheets.`,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }
    return NextResponse.json({ error: "Terjadi kesalahan saat sinkronisasi Google Sheets." }, { status: 500 });
  }
}

