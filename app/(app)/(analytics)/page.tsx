import Link from "next/link";
import { currentAccount, getAccounts } from "@/lib/accounts";
import { getSeries, lastDays, NETWORKS, networksWithData, type Network } from "@/lib/metrics";
import { getPosts, isReel } from "@/lib/posts";
import { NET_COLOR } from "@/lib/networks";
import Growth from "../growth";
import PostsSection from "../posts-section";

const PERIODS = [7, 30, 90];

export default async function Overview({ searchParams }: { searchParams: Promise<{ n?: string; days?: string }> }) {
  const { n, days: d } = await searchParams;
  const account = await currentAccount(await getAccounts());

  if (!account) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <p className="text-sm text-zinc-500">No accounts yet.</p>
        <Link href="/settings" className="btn mt-4 inline-block">
          Add your first account
        </Link>
      </div>
    );
  }

  const networks = await networksWithData(account.id);
  const network = (networks.find((x) => x === n) ?? networks[0]) as Network | undefined;
  const count = PERIODS.includes(Number(d)) ? Number(d) : 30;

  if (!network) {
    return (
      <>
        <div className="card p-8 text-center text-sm text-zinc-500">
          No stats yet for {account.name}. They appear here once the account is connected to Metricool and loaded.
        </div>
      </>
    );
  }

  const days = lastDays(count);
  const [s, all] = await Promise.all([getSeries(account.id, network, days), getPosts(account.id, network, days[0])]);
  const reels = network === "instagram" ? all.filter(isReel) : [];
  const feed = network === "instagram" ? all.filter((p) => !isReel(p)) : all;
  const color = NET_COLOR[network];
  const more = (kind?: string) => `/posts?n=${network}&days=${count}${kind ? `&kind=${kind}` : ""}`;

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-[15px] font-bold">
          Page Overview <span className="font-normal text-zinc-600">({NETWORKS[network]})</span>
        </h1>
        <span className="flex items-center gap-2 text-xs font-semibold text-zinc-600">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--gold)] text-[9px] font-extrabold text-[var(--brand)]" aria-hidden="true">
            {account.name.slice(0, 2).toUpperCase()}
          </span>
          {account.name}
        </span>
      </div>

      <Growth days={days} s={s} level={2} />

      {feed.length > 0 && (
        <PostsSection title="Posts published in period" posts={feed} days={days} moreHref={more()} color={color} singular="post" />
      )}
      {reels.length > 0 && (
        <PostsSection title="Reels published in period" posts={reels} days={days} moreHref={more("reel")} color={color} singular="reel" />
      )}
      {feed.length === 0 && reels.length === 0 && (
        <p className="mt-8 text-sm text-zinc-500">No posts stored for this network in the period.</p>
      )}
    </>
  );
}
