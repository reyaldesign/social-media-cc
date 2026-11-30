import { db } from "@/lib/db";

import { lastDays, NETWORKS, type Network } from "@/lib/common";

// Re-exported so existing imports from "@/lib/metrics" keep working.
export { lastDays, NETWORKS };
export type { Network };

export type Series = Record<string, (number | null)[]>; // metric -> one value per day (null = no data)

export async function networksWithData(accountId: number): Promise<Network[]> {
  const { rows } = await db.query("select distinct network from metrics where account_id=$1", [accountId]);
  const have = new Set<string>(rows.map((r) => r.network));
  return (Object.keys(NETWORKS) as Network[]).filter((n) => have.has(n));
}

export async function getSeries(accountId: number, network: Network, days: string[]): Promise<Series> {
  const { rows } = await db.query(
    "select metric, to_char(day,'YYYY-MM-DD') d, value from metrics where account_id=$1 and network=$2 and day between $3 and $4",
    [accountId, network, days[0], days[days.length - 1]],
  );
  const index = new Map(days.map((d, i) => [d, i]));
  const series: Series = {};
  for (const r of rows) {
    (series[r.metric] ??= days.map(() => null))[index.get(r.d)!] = r.value;
  }
  return series;
}

export const sum = (v: (number | null)[] = []) => v.reduce<number>((a, b) => a + (b ?? 0), 0);
export const last = (v: (number | null)[] = []) => [...v].reverse().find((x) => x !== null) ?? null;
export const first = (v: (number | null)[] = []) => v.find((x) => x !== null) ?? null;
