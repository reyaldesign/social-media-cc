"use server";

import { revalidatePath } from "next/cache";
import { encrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { listBrands } from "@/lib/metricool";
import { requireUser } from "@/lib/session";
import type { SaveState } from "./actions";

const handleOrNull = (v?: string | null) => (v && /^[\w.-]{1,50}$/.test(v.replace(/^@/, "")) ? v.replace(/^@/, "") : null);

export async function addConnection(_prev: SaveState, fd: FormData): Promise<SaveState> {
  await requireUser();
  const label = String(fd.get("label") ?? "").trim();
  const userId = String(fd.get("userId") ?? "").trim();
  const token = String(fd.get("token") ?? "").trim();
  if (!label || !token) return { error: "Label and token are required" };
  if (!/^\d{1,15}$/.test(userId)) return { error: "User ID is the number shown in Metricool's API settings" };

  try {
    const brands = await listBrands(userId, token); // proves the details work before we store anything
    const { rows } = await db.query(
      "insert into connections (label, user_id, token_enc) values ($1,$2,$3) returning id",
      [label, userId, encrypt(token)],
    );
    for (const b of brands) {
      await db.query(
        `insert into accounts (name, tt, ig, yt, connection_id, blog_id) values ($1,$2,$3,$4,$5,$6)
         on conflict (connection_id, blog_id) do nothing`,
        [b.label || `Brand ${b.id}`, handleOrNull(b.tiktok), handleOrNull(b.instagram), handleOrNull(b.youtube), rows[0].id, String(b.id)],
      );
    }
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not connect" };
  }
}

// Accounts stay (their data is ours); they just lose the link to the removed login.
export async function removeConnection(fd: FormData) {
  await requireUser();
  await db.query("delete from connections where id=$1", [Number(fd.get("id"))]);
  revalidatePath("/", "layout");
}
