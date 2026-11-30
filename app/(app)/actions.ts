"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { requireUser } from "@/lib/session";

async function select(fd: FormData) {
  await requireUser();
  const id = Number(fd.get("id"));
  if (Number.isInteger(id) && id > 0) {
    (await cookies()).set("account", String(id), { httpOnly: true, sameSite: "lax", path: "/" });
  }
  revalidatePath("/", "layout");
}

export async function switchAccount(fd: FormData) {
  await select(fd);
}

// From the Summary table: pick a client and jump to its analytics.
export async function openAccount(fd: FormData) {
  await select(fd);
  redirect("/");
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
