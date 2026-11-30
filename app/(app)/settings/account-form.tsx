"use client";

import { useActionState } from "react";
import type { Account } from "@/lib/accounts";
import { saveAccount, type SaveState } from "./actions";

const fieldsList = [
  { name: "name", label: "Account name", placeholder: "Reyal Design", required: true },
  { name: "niche", label: "Niche", placeholder: "What the account is about" },
  { name: "tt", label: "TikTok handle", placeholder: "handle" },
  { name: "ig", label: "Instagram handle", placeholder: "handle" },
  { name: "yt", label: "YouTube handle", placeholder: "handle" },
  { name: "hashtags", label: "Hashtags to track", placeholder: "comma separated, up to 20" },
] as const;

export default function AccountForm({ account }: { account?: Account }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveAccount, {});
  const value = (k: (typeof fieldsList)[number]["name"]) =>
    account ? (k === "hashtags" ? account.hashtags.join(", ") : (account[k] ?? "")) : "";

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      {account && <input type="hidden" name="id" value={account.id} />}
      {fieldsList.map((f) => (
        <label key={f.name}>
          <span className="label">{f.label}</span>
          <input
            name={f.name}
            defaultValue={value(f.name)}
            placeholder={f.placeholder}
            required={"required" in f}
            className="field"
          />
        </label>
      ))}
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn">
          {pending ? "Saving..." : account ? "Save changes" : "Add account"}
        </button>
        {state.ok && <span role="status" className="text-sm text-green-800">Saved</span>}
        {state.error && <span role="alert" className="text-sm text-red-700">{state.error}</span>}
      </div>
    </form>
  );
}
