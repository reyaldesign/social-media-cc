"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export type SaveState = { ok?: boolean; error?: string };

const clean = (v: FormDataEntryValue | null) => String(v ?? "").trim();

// Handles: strip a leading @, allow letters, digits, dot, underscore, dash.
function handle(fd: FormData, key: string, label: string) {
  const h = clean(fd.get(key)).replace(/^@/, "");
  if (!h) return null;
  if (!/^[\w.-]{1,50}$/.test(h)) throw new Error(`${label} handle has characters we can't use`);
  return h;
}

function fields(fd: FormData) {
  const name = clean(fd.get("name"));
  if (!name) throw new Error("Name is required");
  const hashtags = clean(fd.get("hashtags"))
    .split(/[,\s]+/)
    .map((t) => t.replace(/^#/, "").toLowerCase())
    .filter((t) => /^\w{1,50}$/.test(t))
    .slice(0, 20);
  return [
    name,
    clean(fd.get("niche")),
    handle(fd, "tt", "TikTok"),
    handle(fd, "ig", "Instagram"),
    handle(fd, "yt", "YouTube"),
    hashtags,
  ];
}

export async function saveAccount(_prev: SaveState, fd: FormData): Promise<SaveState> {
  await requireUser();
  try {
    const id = Number(fd.get("id"));
    const f = fields(fd);
    if (id) {
      await db.query("update accounts set name=$2, niche=$3, tt=$4, ig=$5, yt=$6, hashtags=$7 where id=$1", [id, ...f]);
    } else {
      await db.query("insert into accounts (name, niche, tt, ig, yt, hashtags) values ($1,$2,$3,$4,$5,$6)", f);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save" };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAccount(fd: FormData) {
  await requireUser();
  await db.query("delete from accounts where id=$1", [Number(fd.get("id"))]);
  revalidatePath("/", "layout");
}
