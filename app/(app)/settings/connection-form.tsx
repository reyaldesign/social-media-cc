"use client";

import { useActionState } from "react";
import type { SaveState } from "./actions";
import { addConnection } from "./connections";

export default function ConnectionForm() {
  const [state, action, pending] = useActionState<SaveState, FormData>(addConnection, {});
  return (
    <form action={action} autoComplete="off" className="grid gap-3 sm:grid-cols-2">
      <label>
        <span className="label">Label</span>
        <input name="label" required placeholder="e.g. Reyal agency login" className="field" />
      </label>
      <label>
        <span className="label">Metricool user ID</span>
        <input name="userId" required inputMode="numeric" placeholder="numbers only" className="field" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">API token</span>
        <input name="token" type="password" required autoComplete="new-password" className="field" />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn">
          {pending ? "Connecting..." : "Connect and import brands"}
        </button>
        {state.ok && <span role="status" className="text-sm text-green-800">Connected. Brands added below.</span>}
        {state.error && <span role="alert" className="text-sm text-red-700">{state.error}</span>}
      </div>
    </form>
  );
}
