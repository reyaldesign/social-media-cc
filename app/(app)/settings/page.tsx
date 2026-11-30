import { getAccounts } from "@/lib/accounts";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { deleteAccount } from "./actions";
import AccountForm from "./account-form";
import ConfirmButton from "./confirm-button";
import ConnectionForm from "./connection-form";
import { removeConnection } from "./connections";

export default async function Settings() {
  await requireUser();
  const accounts = await getAccounts();
  // Never select token_enc for the page: the token is write-only from the UI.
  const { rows: connections } = await db.query("select id, label, user_id from connections order by label");
  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">Metricool logins, and the accounts we track for each one.</p>
      </div>
      <section className="card p-5">
        <h2 className="font-semibold">Metricool connections</h2>
        <p className="mb-4 mt-1 text-sm text-zinc-500">
          Add a Metricool login to import its brands as accounts. Tokens are stored encrypted and cannot be viewed again.
        </p>
        {connections.map((c) => (
          <div key={c.id} className="mb-3 flex items-center justify-between rounded-xl border border-[#eaeaec] px-3 py-2 text-sm">
            <span>
              {c.label} <span className="text-zinc-500">(user {c.user_id})</span>
            </span>
            <form action={removeConnection}>
              <input type="hidden" name="id" value={c.id} />
              <ConfirmButton message={`Disconnect ${c.label}? Its accounts and data stay, but stop syncing.`}>
                Disconnect
              </ConfirmButton>
            </form>
          </div>
        ))}
        <ConnectionForm />
      </section>
      {accounts.map((a) => (
        <section key={a.id} className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">{a.name}</h2>
            <form action={deleteAccount}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton message={`Remove ${a.name} and all its data? This cannot be undone.`}>Remove</ConfirmButton>
            </form>
          </div>
          <AccountForm account={a} />
        </section>
      ))}
      <section className="card p-5">
        <h2 className="mb-4 font-semibold">Add account</h2>
        <AccountForm />
      </section>
    </div>
  );
}
