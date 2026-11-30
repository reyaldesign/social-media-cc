"use client";

import { useEffect, useRef, useState } from "react";
import type { Account } from "@/lib/accounts";
import { NetIcon } from "./net-icons";

// A brand's picture, or its initials when it has none or the picture fails to load. Decorative: the name is always next to it.
export function Logo({ a, size, round }: { a: Pick<Account, "name" | "image">; size: number; round?: boolean }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size };
  const shape = round ? "rounded-full" : "rounded-lg";
  if (!a.image || broken) {
    return (
      <span style={style} aria-hidden="true" className={`flex shrink-0 items-center justify-center ${shape} bg-[var(--gold)] text-xs font-extrabold text-[var(--brand)]`}>
        {a.name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={a.image} alt="" style={style} referrerPolicy="no-referrer" onError={() => setBroken(true)} className={`shrink-0 ${shape} bg-white object-cover`} />;
}

// Brand picker in the top bar, like Metricool's: a list with each brand's logo, name, connected networks and role.
// It has a search box because there are many brands. Tab moves through the list, Escape closes it and returns focus.
export default function Switcher({
  accounts,
  current,
  action,
}: {
  accounts: Account[];
  current?: number;
  action: (fd: FormData) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const selected = accounts.find((a) => a.id === current) ?? accounts[0];

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const shown = accounts.filter((a) => a.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div ref={box} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls="brand-picker"
        aria-label={`Change brand. Current brand: ${selected?.name ?? "none"}`}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg bg-[var(--brand-2)] py-1 pl-1 pr-2 text-left hover:bg-[var(--brand-3)]"
      >
        {selected && <Logo a={selected} size={28} />}
        <span className="hidden max-w-20 truncate text-[13px] font-semibold text-white min-[420px]:inline sm:max-w-36 md:max-w-56">{selected?.name}</span>
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-white/70" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* Stays in the page when closed (just hidden): unmounting it on click would remove the button before its form submits. */}
      <div
        id="brand-picker"
        role="group"
        aria-label="Choose a brand"
        className={`${open ? "" : "hidden"} absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-lg border border-[var(--line)] bg-white text-zinc-800 shadow-2xl`}
      >
        <div className="border-b border-[var(--line)] p-2">
          <input ref={search} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search brands" aria-label="Search brands" className="field" />
        </div>
        <form action={action} className="max-h-[70vh] overflow-y-auto">
          {shown.map((a) => (
            <button
              key={a.id}
              name="id"
              value={a.id}
              aria-current={a.id === selected?.id ? "true" : undefined}
              onClick={() => setOpen(false)}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-zinc-50 ${a.id === selected?.id ? "bg-zinc-100" : ""}`}
            >
              <Logo a={a} size={54} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{a.name}</span>
                <span className="mt-1 flex gap-1 text-zinc-800">
                  {a.networks.map((n) => (
                    <NetIcon key={n} network={n} className="h-[18px] w-[18px]" />
                  ))}
                  <span className="sr-only">Networks: {a.networks.join(", ") || "none"}</span>
                </span>
                {a.role && (
                  <span className="mt-1.5 inline-block rounded-full border border-[#d3c3f5] bg-[#ece4fc] px-2 py-0.5 text-[11px] font-semibold text-[#5b3fa0]">
                    <span className="sr-only">Your role: </span>
                    {a.role}
                  </span>
                )}
              </span>
            </button>
          ))}
          {shown.length === 0 && <p className="p-4 text-sm text-zinc-600">No brand matches.</p>}
        </form>
      </div>
    </div>
  );
}
