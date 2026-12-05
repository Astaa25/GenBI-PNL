import { NextResponse } from "next/server";
import { hashLocalPassword, requireAdmin } from "@/lib/cms/auth";
import {
  createAdminProfile,
  deleteAdminProfile,
  updateAdminProfileRole,
} from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import type { AdminRole } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const body = (await request.json()) as {
      id?: string;
      email?: string;
      fullName?: string;
      role?: AdminRole;
      divisionLabel?: string;
      password?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    const fullName = (body.fullName || "").trim();
    const role = body.role;
    const divisionLabel = (body.divisionLabel || (role === "super_admin" ? "BPH" : "Publikasi dan Sosialisasi")).trim();

    if (!email || !email.includes("@") || fullName.length < 2 || !role || !["super_admin", "editor"].includes(role)) {
      return NextResponse.json(
        { error: "Nama lengkap, email valid, dan peran BPH/Pubsos wajib diisi." },
        { status: 400 }
      );
    }

    const password = (body.password || "").trim();
    const localPasswordHash = password ? hashLocalPassword(password) : undefined;
    if (password && password.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi minimal 6 karakter." },
        { status: 400 }
      );
    }

    const created = await createAdminProfile(
      {
        id: body.id?.trim() || undefined,
        email,
        fullName,
        role,
        divisionLabel,
        localPasswordHash,
      },
      admin
    );

    revalidateSite(["/admin/users"]);
    return NextResponse.json({
      ok: true,
      data: {
        id: created.id,
        email: created.email,
        fullName: created.fullName,
        role: created.role,
        divisionLabel: created.divisionLabel,
        isActive: created.isActive,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const body = (await request.json()) as {
      id?: string;
      role?: AdminRole;
      isActive?: boolean;
    };

    if (
      !body.id ||
      !body.role ||
      !["super_admin", "editor"].includes(body.role) ||
      typeof body.isActive !== "boolean"
    ) {
      return NextResponse.json({ error: "Data pengguna admin tidak valid." }, { status: 400 });
    }

    if (body.id === admin.id && (body.role !== "super_admin" || !body.isActive)) {
      return NextResponse.json(
        { error: "Tidak dapat menurunkan peran atau menonaktifkan akun Anda sendiri." },
        { status: 400 }
      );
    }

    await updateAdminProfileRole(body.id, body.role, body.isActive, admin);
    revalidateSite(["/admin/users"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID akun admin wajib disertakan." }, { status: 400 });
    }
    if (id === admin.id) {
      return NextResponse.json(
        { error: "Tidak dapat menghapus akun yang sedang aktif Anda gunakan." },
        { status: 400 }
      );
    }
    await deleteAdminProfile(id, admin);
    revalidateSite(["/admin/users"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

