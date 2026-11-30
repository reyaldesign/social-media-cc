import { currentAccount, getAccounts } from "@/lib/accounts";
import { db } from "@/lib/db";
import { lastDays, networksWithData } from "@/lib/metrics";
import AnalyticsShell, { type Counts } from "../analytics-shell";

// The sidebar, tabs and period box live here, so they stay put while only the page inside changes.
// This runs again only after something that changes it, such as switching brand.
export default async function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  const account = await currentAccount(await getAccounts());
  const networks = account ? await networksWithData(account.id) : [];
  // Posts and reels stored per network inside each period, so a tab shows only when it has something to list.
  const counts: Counts = {};
  if (account) {
    const [d7, d30, d90] = [7, 30, 90].map((d) => lastDays(d)[0]);
    const { rows } = await db.query(
      `select network, (kind = 'reel') as reel,
              count(*) filter (where published_at >= $2::date)::int as d7,
              count(*) filter (where published_at >= $3::date)::int as d30,
              count(*) filter (where published_at >= $4::date)::int as d90
         from posts where account_id=$1 group by 1, 2`,
      [account.id, d7, d30, d90],
    );
    for (const r of rows) {
      const c = ((counts[r.network] ??= { posts: {}, reels: {} })[r.reel ? "reels" : "posts"]);
      c[7] = (c[7] ?? 0) + r.d7;
      c[30] = (c[30] ?? 0) + r.d30;
      c[90] = (c[90] ?? 0) + r.d90;
    }
  }

  return (
    <AnalyticsShell account={account ? { name: account.name, image: account.image } : null} networks={networks} counts={counts}>
      {children}
    </AnalyticsShell>
  );
}
