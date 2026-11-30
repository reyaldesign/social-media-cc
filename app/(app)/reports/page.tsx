import { currentAccount, getAccounts } from "@/lib/accounts";
import { db } from "@/lib/db";
import { createReport, revokeReport } from "./actions";
import ConfirmButton from "../settings/confirm-button";

const ERRORS: Record<string, string> = {
  nodata: "This account has no stats yet, so there is nothing to report.",
  account: "That account no longer exists.",
};

export default async function Reports({ searchParams }: { searchParams: Promise<{ error?: string; new?: string }> }) {
  const { error, new: fresh } = await searchParams;
  const account = await currentAccount(await getAccounts());
  if (!account) return <p className="p-8 text-sm text-zinc-500">No accounts yet. Add one in Settings.</p>;

  const { rows } = await db.query(
    `select token, days, created_by,
            to_char(created_at,'Mon DD, YYYY') created, to_char(expires_at,'Mon DD, YYYY') expires,
            case when revoked_at is not null then 'Revoked' when expires_at < now() then 'Expired' else 'Active' end status
       from reports where account_id=$1 order by created_at desc limit 50`,
    [account.id],
  );
  const base = (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const link = (t: string) => `${base}/r/${t}`;
  const newest = rows.find((r) => r.token === fresh);
  const select = "field w-auto";

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{account.name} reports</h1>
        <p className="mt-1 text-sm text-zinc-500">
          A report freezes today&apos;s numbers into a link you can send to the client. Anyone with the link can read it, so
          it carries no internal notes and no other client&apos;s data.
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{ERRORS[error] ?? "Could not create the report."}</p>}

      {newest && (
        <div className="card border-green-300 bg-green-50 p-4">
          <p className="text-sm font-medium text-green-800">Report link ready. Copy it now or find it in the list below.</p>
          <input readOnly value={link(newest.token)} aria-label="Report link" className="field mt-2" />
        </div>
      )}

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">New report</h2>
        <form action={createReport} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="account" value={account.id} />
          <label>
            <span className="label">Period</span>
            <select name="days" defaultValue="30" className={select}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </label>
          <label>
            <span className="label">Link works for</span>
            <select name="expires" defaultValue="30" className={select}>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="90">90 days</option>
            </select>
          </label>
          <button className="btn">Create report link</button>
        </form>
      </section>

      <section className="card divide-y divide-[#eaeaec]">
        {rows.length === 0 && <p className="p-5 text-sm text-zinc-500">No reports yet for this account.</p>}
        {rows.map((r) => (
          <div key={r.token} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <div className="font-medium">
                Last {r.days} days <span className="font-normal text-zinc-500">created {r.created} by {r.created_by}</span>
              </div>
              <div className="text-xs text-zinc-500">
                <span className={r.status === "Active" ? "font-medium text-green-700" : "font-medium text-zinc-500"}>{r.status}</span>
                {" "}· expires {r.expires}
              </div>
            </div>
            <div className="flex items-center gap-4">
              {r.status === "Active" && (
                <a href={`/r/${r.token}`} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-3)] hover:underline">
                  Open
                </a>
              )}
              {r.status === "Active" && (
                <form action={revokeReport}>
                  <input type="hidden" name="token" value={r.token} />
                  <ConfirmButton message="Revoke this link? The client will no longer be able to open it.">Revoke</ConfirmButton>
                </form>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
