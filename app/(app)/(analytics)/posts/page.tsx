import Link from "next/link";
import { currentAccount, getAccounts } from "@/lib/accounts";
import { db } from "@/lib/db";
import { lastDays, NETWORKS, networksWithData, type Network } from "@/lib/metrics";
import type { PostRow } from "@/lib/posts";
import Form from "next/form";
import { NET_COLOR } from "@/lib/networks";
import PostsTable from "../../posts-table";

const PERIODS = [7, 30, 90];
const PER_PAGE = 25;
const ORDER: Record<string, string> = {
  date: "published_at",
  views: "views",
  reach: "reach",
  likes: "likes",
  comments: "comments",
  shares: "shares",
  saves: "saves",
};

export default async function Posts({
  searchParams,
}: {
  searchParams: Promise<{ n?: string; kind?: string; q?: string; sort?: string; page?: string; days?: string }>;
}) {
  const { n, kind, q = "", sort, page, days: d } = await searchParams;
  const account = await currentAccount(await getAccounts());
  if (!account) return <p className="p-8 text-sm text-zinc-500">No accounts yet. Add one in Settings.</p>;

  const networks = await networksWithData(account.id);
  const network = (networks.find((x) => x === n) ?? networks[0]) as Network | undefined;
  const count = PERIODS.includes(Number(d)) ? Number(d) : 30;
  if (!network) {
    return (
      <>
        <div className="card p-8 text-center text-sm text-zinc-500">No posts stored for this account yet.</div>
      </>
    );
  }

  const since = lastDays(count)[0];
  const insta = network === "instagram";
  const reelTab = insta && kind === "reel";
  // Instagram splits reels from feed posts, like Metricool. Other networks list everything.
  const kindSql = !insta ? "true" : reelTab ? "kind = 'reel'" : "kind is distinct from 'reel'";
  const key = ORDER[sort ?? ""] ? (sort as string) : "date";
  const like = q.trim().replace(/[\\%_]/g, "\\$&");
  const pageNo = Math.max(1, Number(page) || 1);

  const base = `from posts where account_id=$1 and network=$2 and published_at >= $3::date and ${kindSql}`;
  const [{ rows }, { rows: total }, { rows: avgRows }] = await Promise.all([
    db.query<PostRow>(
      `select network, kind, to_char(published_at,'YYYY-MM-DD') as day, to_char(published_at,'Mon DD, YYYY') as label,
              caption, url, image, views, reach, likes, comments, shares, saves
         ${base} and ($4 = '' or caption ilike '%'||$4||'%')
        order by ${ORDER[key]} desc nulls last limit ${PER_PAGE} offset ${(pageNo - 1) * PER_PAGE}`,
      [account.id, network, since, like],
    ),
    db.query(`select count(*)::int n ${base} and ($4 = '' or caption ilike '%'||$4||'%')`, [account.id, network, since, like]),
    db.query(
      `select avg(views) views, avg(reach) reach, avg(likes) likes, avg(comments) comments, avg(shares) shares, avg(saves) saves ${base}`,
      [account.id, network, since],
    ),
  ]);

  const url = (o: { sort?: string; page?: number }) => {
    const p = new URLSearchParams({ n: network, days: String(count) });
    if (reelTab) p.set("kind", "reel");
    if (q) p.set("q", q);
    p.set("sort", o.sort ?? key);
    if (o.page && o.page > 1) p.set("page", String(o.page));
    return `/posts?${p}`;
  };
  const pages = Math.max(1, Math.ceil(total[0].n / PER_PAGE));
  const label = reelTab ? "Reels" : insta ? "Feed posts" : "Posts";

  return (
    <>
      <h1 className="mb-3 text-[15px] font-bold">
        {label} published in period <span className="font-normal text-zinc-500">({NETWORKS[network]})</span>
      </h1>

      <div className="card overflow-hidden">
        <Form action="/posts" role="search" className="flex flex-wrap gap-2 border-b border-[var(--line)] p-3">
          <input type="hidden" name="n" value={network} />
          <input type="hidden" name="days" value={count} />
          {reelTab && <input type="hidden" name="kind" value="reel" />}
          <input type="hidden" name="sort" value={key} />
          <input name="q" defaultValue={q} placeholder="Search captions" aria-label="Search captions" className="field max-w-xs" />
          <button className="btn">Search</button>
          <span className="ml-auto self-center text-xs text-zinc-600" role="status">
            {total[0].n} {total[0].n === 1 ? "item" : "items"}
            {q ? ` matching "${q}"` : ""}
          </span>
        </Form>

        {rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-zinc-500">Nothing found for this period. Try a longer one.</p>
        ) : (
          <PostsTable
            rows={rows}
            avg={avgRows[0]}
            sort={key}
            sortHref={(k) => url({ sort: k })}
            color={NET_COLOR[network]}
            caption={`${label} on ${NETWORKS[network]}, ${count} day period, sorted by ${key}`}
          />
        )}

        {pages > 1 && (
          <nav aria-label="Pagination" className="flex items-center justify-end gap-3 border-t border-[var(--line)] p-3 text-xs font-bold">
            <span className="text-zinc-600">
              Page {pageNo} of {pages}
            </span>
            {pageNo > 1 && (
              <Link href={url({ page: pageNo - 1 })} className="rounded-md border border-[var(--line)] px-3 py-2 hover:bg-zinc-50">
                Previous
              </Link>
            )}
            {pageNo < pages && (
              <Link href={url({ page: pageNo + 1 })} className="rounded-md border border-[var(--line)] px-3 py-2 hover:bg-zinc-50">
                Next
              </Link>
            )}
          </nav>
        )}
      </div>
      <p className="mt-2 text-xs text-zinc-600">Audit compares a post with this account&apos;s average on the same network and period.</p>
    </>
  );
}
