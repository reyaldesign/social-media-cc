import Link from "next/link";
import { db } from "@/lib/db";
import { lastDays } from "@/lib/metrics";
import { NET_COLOR } from "@/lib/networks";
import { openAccount } from "../../actions";
import { fmt } from "../../chart";

const PERIODS = [7, 30, 90];
const SORTS: Record<string, string> = { name: "name", followers: "followers desc nulls last", change: "change desc nulls last", views: "views desc nulls last", content: "content desc nulls last" };

export default async function Summary({ searchParams }: { searchParams: Promise<{ days?: string; sort?: string }> }) {
  const { days: d, sort } = await searchParams;
  const count = PERIODS.includes(Number(d)) ? Number(d) : 30;
  const key = SORTS[sort ?? ""] ? (sort as string) : "name";

  // One row per brand across its networks. Followers add up across networks, so read the column as total audience.
  const { rows } = await db.query(
    `with per as (
       select account_id, network,
              (array_agg(value order by day desc) filter (where metric='followers'))[1] f_now,
              (array_agg(value order by day asc)  filter (where metric='followers'))[1] f_start,
              coalesce(sum(value) filter (where metric='views'), 0) views,
              coalesce(sum(value) filter (where metric='posts'), 0) content
         from metrics where day >= $1::date group by account_id, network)
     select a.id, a.name,
            coalesce((select array_agg(p.network order by p.network) from per p where p.account_id=a.id), '{}') networks,
            (select sum(f_now) from per p where p.account_id=a.id) followers,
            (select sum(f_now - f_start) from per p where p.account_id=a.id) change,
            (select sum(views) from per p where p.account_id=a.id) views,
            (select sum(content) from per p where p.account_id=a.id) content
       from accounts a order by ${SORTS[key]}, a.name`,
    [lastDays(count)[0]],
  );

  const th = "px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-zinc-600";
  const head = (k: string, label: string, right = true) => (
    <th scope="col" aria-sort={key === k ? (k === "name" ? "ascending" : "descending") : undefined} className={`${th} ${right ? "text-right" : ""}`}>
      <Link href={`/summary?days=${count}&sort=${k}`} className={`-my-2 inline-block py-2 ${key === k ? "text-[var(--brand)]" : "hover:text-zinc-900"}`}>
        {label}
        {key === k && k !== "name" ? " ↓" : ""}
        <span className="sr-only">{k === "name" ? ", sort by name" : ", sort highest first"}</span>
      </Link>
    </th>
  );

  return (
    <>
      <h1 className="mb-3 text-[15px] font-bold">Summary of all brands</h1>
      <div className="card relative overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <caption className="sr-only">All brands with followers, change, views and content for the last {count} days</caption>
          <thead className="border-b border-[var(--line)] bg-zinc-50">
            <tr>
              {head("name", "Brand", false)}
              <th scope="col" className={th}>
                Networks
              </th>
              {head("followers", "Followers")}
              {head("change", "Change")}
              {head("views", "Views")}
              {head("content", "Content")}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2.5">
                  <form action={openAccount}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="flex items-center gap-2 text-left font-bold hover:underline">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--gold)] text-[9px] font-extrabold text-[var(--brand)]">
                        {r.name.slice(0, 2).toUpperCase()}
                      </span>
                      {r.name}
                    </button>
                  </form>
                </td>
                <td className="px-3 py-2.5">
                  <span className="flex gap-1">
                    {(r.networks as string[]).map((n) => (
                      <span key={n} title={n} className="h-3 w-3 rounded-sm" style={{ background: NET_COLOR[n] }} aria-hidden="true" />
                    ))}
                    <span className="sr-only">{(r.networks as string[]).join(", ") || "none"}</span>
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmt(r.followers)}</td>
                <td className={`px-3 py-2.5 text-right tabular-nums ${Number(r.change) > 0 ? "font-bold text-green-700" : Number(r.change) < 0 ? "font-bold text-red-600" : ""}`}>
                  {r.change === null ? "-" : `${Number(r.change) > 0 ? "+" : ""}${fmt(Number(r.change))}`}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmt(r.views)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmt(r.content)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-600">
        Followers add up across a brand&apos;s networks. Views and content count what each network reported in the period. Click a brand to open it.
      </p>
    </>
  );
}
