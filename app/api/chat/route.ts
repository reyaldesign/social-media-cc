import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { auth } from "@/auth";
import { currentAccount, getAccounts } from "@/lib/accounts";
import { buildTools, SYSTEM, type Proposal } from "@/lib/assistant";

// Staff-only chat. History lives in the browser and is re-sent each time: nothing is stored on our side.
const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(20),
});

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
// Server-side fallbacks exist only for some models. Haiku and older models run without them.
const WITH_FALLBACK = /^claude-(opus-5|sonnet-5-5|fable)/.test(MODEL);

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!(await auth())) return reply({ error: "Sign in first." }, 401);
  if (!process.env.ANTHROPIC_API_KEY) {
    return reply({ error: "The assistant is not set up yet. Add ANTHROPIC_API_KEY to the server's .env file." }, 503);
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user") return reply({ error: "Bad request." }, 400);
  const messages = parsed.data.messages;

  // Context goes on the latest user message, so the cached system prompt and tools stay identical across requests.
  const viewing = await currentAccount(await getAccounts());
  const today = new Date().toISOString().slice(0, 10);
  const context = `[Today is ${today}.${viewing ? ` The staff member is currently viewing the account "${viewing.name}" (id ${viewing.id}).` : ""}]`;
  const last = messages.length - 1;
  const withContext = messages.map((m, i) => (i === last ? { ...m, content: `${context}\n\n${m.content}` } : m));

  const proposals: Proposal[] = [];
  try {
    const client = new Anthropic();
    const final = await client.beta.messages
      .toolRunner({
        model: MODEL,
        max_tokens: 4096,
        system: SYSTEM,
        tools: buildTools(proposals),
        messages: withContext,
        max_iterations: 8,
        output_config: { effort: "medium" },
        ...(WITH_FALLBACK ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      })
      .runUntilDone();

    // Token counts only. Never log what staff asked or what the data said.
    console.log(JSON.stringify({ chat: "ok", model: final.model, usage: final.usage }));

    if (final.stop_reason === "refusal") return reply({ reply: "I can't help with that request.", proposals: [] });
    const text = final.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    const note = final.stop_reason === "max_tokens" ? "\n\n(The answer was cut off. Ask me to continue.)" : "";
    return reply({ reply: (text || "I could not produce an answer. Try rephrasing.") + note, proposals });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return reply({ error: "The assistant is busy. Try again in a minute." }, 429);
    if (e instanceof Anthropic.AuthenticationError) return reply({ error: "The server's Anthropic API key was rejected." }, 502);
    if (e instanceof Anthropic.APIError) {
      console.error("chat api error", e.status, String(e.message).slice(0, 400)); // error text only, never the question or the data
      return reply({ error: `The assistant service returned an error (${e.status}).` }, 502);
    }
    console.error("chat failed", e instanceof Error ? e.message : "unknown");
    return reply({ error: "Something went wrong." }, 500);
  }
}
