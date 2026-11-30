"use client";

import { useEffect, useRef, useState } from "react";
import { createReport } from "../reports/actions";

type Proposal = { accountId: number; name: string; days: number };
type Msg = { role: "user" | "assistant"; content: string; proposals?: Proposal[] };

export default function Chat({ accountName }: { accountName?: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); // braces matter: an effect must not return a value
  }, [messages, pending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setError("");
    setPending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-20).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setMessages([...next, { role: "assistant", content: data.reply, proposals: data.proposals }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  const starters = [
    accountName && `How did ${accountName} do over the last 30 days?`,
    accountName && `What were the best posts for ${accountName} this month?`,
    "Which accounts grew the most in the last 30 days?",
    "Which accounts published the least content this month?",
  ].filter(Boolean) as string[];

  return (
    <div className="flex h-[calc(100vh-14rem)] min-h-96 flex-col">
      <div className="card flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-zinc-500">Ask about any account. Answers come from the numbers stored in this dashboard.</p>
            <div className="flex flex-wrap gap-2">
              {starters.map((s) => (
                <button key={s} onClick={() => send(s)} className="rounded-full border border-[#eaeaec] bg-white px-3 py-1.5 text-left text-sm text-zinc-700 hover:bg-zinc-50">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-[var(--brand)] text-white" : "bg-zinc-100 text-zinc-900"}`}>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.content}</p>
              {m.proposals?.map((p) => (
                <form key={`${p.accountId}-${p.days}`} action={createReport} className="mt-3">
                  <input type="hidden" name="account" value={p.accountId} />
                  <input type="hidden" name="days" value={p.days} />
                  <input type="hidden" name="expires" value="30" />
                  <button className="btn">Create report link: {p.name}, last {p.days} days</button>
                  <p className="mt-1 text-xs text-zinc-500">Makes a client link that works for 30 days. Nothing is shared until you send it.</p>
                </form>
              ))}
            </div>
          </div>
        ))}
        {pending && <p role="status" className="text-sm text-zinc-600">Looking at the numbers...</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={4000}
          placeholder="Ask a question"
          aria-label="Ask a question"
          className="field"
        />
        <button disabled={pending || !input.trim()} className="btn">
          Send
        </button>
      </form>
    </div>
  );
}
