import Link from "next/link";
import type { PostRow } from "@/lib/posts";
import Chart, { Donut, fmt } from "./chart";
import { COLORS, GreyTile, Panel, Tile } from "./growth";
import PostsTable from "./posts-table";

const PALETTE = [COLORS.blue, COLORS.green, COLORS.pink, COLORS.amber, COLORS.teal, COLORS.violet];

const interactions = (p: PostRow) => (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0) + (p.saves ?? 0);

function perDay(days: string[], posts: PostRow[], value: (p: PostRow) => number | null) {
  const m = new Map<string, number>();
  for (const p of posts) {
    const v = value(p);
    if (v !== null) m.set(p.day, (m.get(p.day) ?? 0) + v);
  }
  return days.map((d) => m.get(d) ?? null);
}

function groupBy(posts: PostRow[], value: (p: PostRow) => number) {
  const m = new Map<string, number>();
  for (const p of posts) m.set(p.kind ?? "post", (m.get(p.kind ?? "post") ?? 0) + value(p));
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, v], i) => ({ label, value: v, color: PALETTE[i % PALETTE.length] }));
}

// "Posts published in period" and "Reels published in period": Overview, Interactions, averages,
// type donuts and a short list. All numbers come from the posts stored for the period.
export default function PostsSection({
  title,
  posts,
  days,
  moreHref,
  color,
  singular,
}: {
  title: string;
  posts: PostRow[];
  days: string[];
  moreHref: string;
  color: string;
  singular: string;
}) {
  const n = posts.length;
  const sumOf = (k: keyof PostRow) => posts.reduce((a, p) => a + ((p[k] as number | null) ?? 0), 0);
  const has = (k: keyof PostRow) => posts.some((p) => p[k] !== null);
  const reachPosts = posts.filter((p) => p.reach !== null);
  const reachSum = reachPosts.reduce((a, p) => a + (p.reach ?? 0), 0);
  const inter = posts.reduce((a, p) => a + interactions(p), 0);
  const engagement = reachSum > 0 ? (posts.reduce((a, p) => a + (p.reach !== null ? interactions(p) : 0), 0) / reachSum) * 100 : null;
  const weeks = Math.max(1, days.length / 7);

  return (
    <section className="mt-8 space-y-4">
      <h2 className="text-[15px] font-bold">{title}</h2>

      <Panel
        title="Overview"
        tiles={
          <>
            {engagement !== null && <Tile value={`${engagement.toFixed(1)}%`} label="Engagement" color={COLORS.blue} />}
            <Tile value={fmt(inter)} label="Interactions" color={COLORS.lavender} />
            {reachPosts.length > 0 && <Tile value={fmt(Math.round(reachSum / reachPosts.length))} label={`Avg reach per ${singular}`} color={COLORS.pink} />}
            {has("views") && <Tile value={fmt(sumOf("views"))} label="Views" color={COLORS.violet} />}
            <Tile value={fmt(n)} label={n === 1 ? singular[0].toUpperCase() + singular.slice(1) : `${singular[0].toUpperCase() + singular.slice(1)}s`} color={COLORS.amber} />
          </>
        }
      >
        <Chart
          label={`${singular[0].toUpperCase() + singular.slice(1)}s published, with views and reach, by day`}
          days={days}
          layers={[
            { name: `${singular}s published`, values: perDay(days, posts, () => 1), kind: "bar", color: "#e9a42c" },
            { name: "Views", values: perDay(days, posts, (p) => p.views), kind: "line", color: "#8d94ef" },
            ...(has("reach") ? [{ name: "Reach", values: perDay(days, posts, (p) => p.reach), kind: "line" as const, color: "#f4a9cd" }] : []),
          ]}
        />
      </Panel>

      <Panel
        title="Interactions"
        tiles={
          <>
            {has("likes") && <Tile value={fmt(sumOf("likes"))} label="Likes" color={COLORS.green} />}
            {has("comments") && <Tile value={fmt(sumOf("comments"))} label="Comments" color={COLORS.lavender} />}
            {has("shares") && <Tile value={fmt(sumOf("shares"))} label="Shares" color={COLORS.pink} />}
            {has("saves") && <Tile value={fmt(sumOf("saves"))} label="Saves" color={COLORS.teal} />}
            <Tile value={fmt(n)} label={n === 1 ? singular[0].toUpperCase() + singular.slice(1) : `${singular[0].toUpperCase() + singular.slice(1)}s`} color={COLORS.amber} />
          </>
        }
      >
        <Chart
          label={`Interactions on ${singular}s by day`}
          days={days}
          layers={[
            { name: `${singular}s published`, values: perDay(days, posts, () => 1), kind: "bar", color: "#e9a42c" },
            { name: "Interactions", values: perDay(days, posts, interactions), kind: "line", color: "#7ccb9b" },
          ]}
        />
      </Panel>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <GreyTile value={fmt(Math.round((n / Math.max(1, days.length)) * 100) / 100)} label="Daily posts" />
        <GreyTile value={fmt(Math.round((n / weeks) * 100) / 100)} label="Posts per week" />
        <GreyTile value={fmt(n ? Math.round((inter / n) * 10) / 10 : null)} label="Interactions per post" />
        <GreyTile value={fmt(has("views") && n ? Math.round(sumOf("views") / n) : null)} label="Views per post" />
        <GreyTile value={fmt(reachPosts.length ? Math.round(reachSum / reachPosts.length) : null)} label="Reach per post" />
        <GreyTile value={engagement === null ? "-" : `${engagement.toFixed(1)}%`} label="Avg engagement" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Types">
          <Donut label={`${singular}s by type`} items={groupBy(posts, () => 1)} />
        </Panel>
        <Panel title="Views by type">
          <Donut label={`Views by ${singular} type`} items={groupBy(posts, (p) => p.views ?? 0)} />
        </Panel>
      </div>

      <Panel title={`List of ${singular}s`}>
        <PostsTable rows={posts.slice(0, 5)} color={color} caption={`Latest ${singular}s in the period`} />
        <div className="mt-3 text-right">
          <Link href={moreHref} className="inline-block py-1.5 text-[13px] font-bold text-[var(--brand-3)] hover:underline">
            See all {n} {singular}s →
          </Link>
        </div>
      </Panel>
    </section>
  );
}
