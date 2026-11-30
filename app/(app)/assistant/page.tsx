import { currentAccount, getAccounts } from "@/lib/accounts";
import Chat from "./chat";

export default async function Assistant() {
  const account = await currentAccount(await getAccounts());
  const ready = !!process.env.ANTHROPIC_API_KEY;
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Assistant</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Ask about status, trends and top posts. It can prepare a client report, and you decide whether to create the link.
        </p>
      </div>
      {ready ? (
        <Chat accountName={account?.name} />
      ) : (
        <div className="card p-6 text-sm text-zinc-600">
          The assistant is not set up yet. Add <code>ANTHROPIC_API_KEY</code> to the server&apos;s <code>.env</code> file and restart.
        </div>
      )}
    </div>
  );
}
