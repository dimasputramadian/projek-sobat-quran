import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-auth";

const roleSchema = z.object({
  role: z.enum(["member", "admin"]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    return adminErrorResponse(error);
  }

  const { supabase, user } = admin;
  const { userId } = await params;

  if (!userId) {
    return NextResponse.json({ error: "User tidak valid." }, { status: 400 });
  }

  // Admin v1: an admin may not change their own role.
  if (userId === user.id) {
    return NextResponse.json(
      { error: "Anda tidak dapat mengubah role sendiri." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = roleSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Role tidak valid. Gunakan member atau admin." },
      { status: 400 }
    );
  }

  // The RPC re-checks admin privileges, rejects self-changes, validates the
  // role whitelist and updates the row as a trusted SECURITY DEFINER function.
  // This keeps the profiles role-escalation trigger intact for every other
  // update path and never uses a service_role key in the browser.
  const { error } = await supabase.rpc("admin_set_user_role", {
    p_user_id: userId,
    p_role: parsed.data.role,
  });

  if (error) {
    const message = error.message ?? "";

    if (
      error.code === "42501" ||
      message.includes("forbidden") ||
      message.includes("cannot change own role")
    ) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengubah role user ini." },
        { status: 403 }
      );
    }

    if (error.code === "P0002" || message.includes("user not found")) {
      return NextResponse.json(
        { error: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    if (error.code === "22023" || message.includes("invalid role")) {
      return NextResponse.json(
        { error: "Role tidak valid." },
        { status: 400 }
      );
    }

    if (
      error.code === "42883" ||
      error.code === "PGRST202" ||
      message.includes("admin_set_user_role") ||
      message.includes("Role cannot be changed by user")
    ) {
      return NextResponse.json(
        {
          error:
            "Migrasi 013_admin_management.sql belum diterapkan pada database.",
        },
        { status: 503 }
      );
    }

    console.error("Error changing user role:", error);
    return NextResponse.json(
      { error: "Gagal mengubah role user." },
      { status: 500 }
    );
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");

  return NextResponse.json({ ok: true, role: parsed.data.role });
}
