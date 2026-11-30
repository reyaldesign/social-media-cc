"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { buildSnapshot, newToken } from "@/lib/report";
import { requireUser } from "@/lib/session";

const choice = (v: FormDataEntryValue | null, allowed: number[], fallback: number) =>
  allowed.includes(Number(v)) ? Number(v) : fallback;

export async function createReport(fd: FormData) {
  const session = await requireUser();
  const accountId = Number(fd.get("account"));
  const count = choice(fd.get("days"), [7, 30, 90], 30);
  const expires = choice(fd.get("expires"), [7, 30, 90], 30);

  const { rows } = await db.query("select name from accounts where id=$1", [accountId]);
  if (!rows[0]) redirect("/reports?error=account");
  const snapshot = await buildSnapshot(accountId, rows[0].name, count);
  if (!snapshot) redirect("/reports?error=nodata");

  const token = newToken();
  await db.query(
    `insert into reports (token, account_id, days, snapshot, created_by, expires_at)
     values ($1, $2, $3, $4, $5, now() + $6::int * interval '1 day')`,
    [token, accountId, count, JSON.stringify(snapshot), session.user?.email ?? "unknown", expires],
  );
  revalidatePath("/reports");
  redirect(`/reports?new=${token}`);
}

// Revoking is immediate: the public page checks revoked_at on every view.
export async function revokeReport(fd: FormData) {
  await requireUser();
  await db.query("update reports set revoked_at = now() where token=$1 and revoked_at is null", [String(fd.get("token"))]);
  revalidatePath("/reports");
}
