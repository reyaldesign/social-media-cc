import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { getSeries, lastDays, networksWithData, type Network, type Series } from "@/lib/metrics";

export type ReportPost = {
  network: string;
  kind: string | null;
  day: string;
  caption: string;
  url: string;
  image: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
};

export type Snapshot = {
  account: string;
  days: string[];
  generated: string; // ISO time
  networks: { network: Network; series: Series }[];
  posts: ReportPost[];
};

export const TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;
export const newToken = () => randomBytes(24).toString("base64url"); // 192 bits, 32 chars

// Freeze everything a client report shows, so the link keeps showing the same numbers.
// Returns null when the account has no stats at all (nothing worth sending).
export async function buildSnapshot(accountId: number, name: string, count: number): Promise<Snapshot | null> {
  const days = lastDays(count);
  const nets = await networksWithData(accountId);
  if (nets.length === 0) return null;

  const networks = await Promise.all(nets.map(async (network) => ({ network, series: await getSeries(accountId, network, days) })));
  const { rows: posts } = await db.query<ReportPost>(
    `select network, kind, to_char(published_at,'Mon DD, YYYY') as day, caption, url, image, views, likes, comments, shares
       from posts where account_id=$1 and published_at >= $2::date
      order by views desc nulls last limit 6`,
    [accountId, days[0]],
  );
  return { account: name, days, generated: new Date().toISOString(), networks, posts };
}
