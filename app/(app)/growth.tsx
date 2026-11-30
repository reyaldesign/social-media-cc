import { first, last, sum, type Series } from "@/lib/metrics";
import Chart, { fmt } from "./chart";

export const COLORS = {
  green: "#7ccb9b",
  pink: "#f4a9cd",
  lavender: "#c3b3e6",
  amber: "#e9a42c",
  blue: "#8d94ef",
  violet: "#a587d8",
  teal: "#6cc5c8",
};

export function Tile({ value, label, color, arrow }: { value: string; label: string; color: string; arrow?: "up" | "down" | null }) {
  return (
    <div className="tile" style={{ background: color }}>
      <b>
        {value}
        {arrow && (
          <small className="ml-1 text-xs" aria-hidden="true">
            {arrow === "up" ? "▲" : "▼"}
          </small>
        )}
      </b>
      <span>
        {label}
        {arrow && <span className="sr-only">{arrow === "up" ? ", rising" : ", falling"}</span>}
      </span>
    </div>
  );
}

export const GreyTile = ({ value, label }: { value: string; label: string }) => (
  <div className="tile tile-grey">
    <b className="!text-xl">{value}</b>
    <span>{label}</span>
  </div>
);

// A titled card with tiles on the right and a chart below, the building block of every Metricool page.
// `level` is the heading level, so the page outline stays in order wherever the panel sits.
export function Panel({ title, tiles, children, level = 3 }: { title: string; tiles?: React.ReactNode; children?: React.ReactNode; level?: 2 | 3 }) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section className="card p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <Heading className="text-[15px] font-bold">{title}</Heading>
        {tiles && <div className="flex flex-wrap gap-2">{tiles}</div>}
      </div>
      {children}
    </section>
  );
}

// The Growth, Balance and Views cards for one network. Shared by the Overview and the client report,
// so both always compute and look the same.
export default function Growth({ days: allDays, s: all, level = 3 }: { days: string[]; s: Series; level?: 2 | 3 }) {
  // Start at the first day that has any data, so a 90-day view of an account with 30 days of history
  // charts and averages those 30 days, not 90.
  const start = Math.max(0, allDays.findIndex((_, i) => Object.values(all).some((v) => v[i] !== null)));
  const days = allDays.slice(start);
  const s: Series = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.slice(start)]));
  const count = days.length;
  const followersNow = last(s.followers);
  const growth = followersNow !== null && first(s.followers) !== null ? followersNow - first(s.followers)! : null;
  const posts = sum(s.posts);
  const gained = sum(s.gained);
  const lost = sum(s.lost);
  const has = (m: string) => s[m]?.some((v) => v !== null);
  const arrow = growth === null || growth === 0 ? null : growth > 0 ? "up" : "down";

  return (
    <div className="space-y-4">
      <Panel
        level={level}
        title="Growth"
        tiles={
          <>
            <Tile value={fmt(followersNow)} label="Followers" color={COLORS.green} arrow={arrow} />
            {has("views") && <Tile value={fmt(sum(s.views))} label="Views" color={COLORS.pink} />}
            {has("visits") && <Tile value={fmt(sum(s.visits))} label="Page visits" color={COLORS.lavender} />}
            {has("posts") && <Tile value={fmt(posts)} label="Total content" color={COLORS.amber} />}
          </>
        }
      >
        <Chart
          label="Followers and content published per day"
          days={days}
          layers={[
            { name: "Content published", values: s.posts ?? [], kind: "bar", color: "#e9a42c" },
            { name: "Followers", values: s.followers ?? [], kind: "line", color: "#7ccb9b" },
          ]}
        />
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <GreyTile value={fmt(growth === null ? null : growth / count)} label="Average daily new followers" />
          {has("visits") && <GreyTile value={fmt(sum(s.visits) / count)} label="Daily page views" />}
          {has("posts") && <GreyTile value={fmt(posts / count)} label="Daily posts" />}
          {has("posts") && <GreyTile value={fmt((posts / count) * 7)} label="Posts per week" />}
        </div>
      </Panel>

      {gained + lost > 0 && (
        <Panel
          level={level}
          title="Balance of followers"
          tiles={
            <>
              <Tile value={fmt(gained)} label="Acquired" color={COLORS.blue} arrow={gained > 0 ? "up" : null} />
              <Tile value={fmt(lost)} label="Lost" color={COLORS.pink} />
              {has("posts") && <Tile value={fmt(posts)} label="Total content" color={COLORS.amber} />}
            </>
          }
        >
          <Chart
            label="Followers gained and lost per day"
            days={days}
            layers={[
              { name: "Gained", values: s.gained ?? [], kind: "bar", color: "#8d94ef" },
              { name: "Lost", values: s.lost ?? [], kind: "bar", color: "#f4a9cd" },
            ]}
          />
        </Panel>
      )}

      {has("views") && (
        <Panel level={level} title="Posts viewed in period" tiles={<Tile value={fmt(sum(s.views))} label="Views" color={COLORS.green} />}>
          <Chart label="Views per day" days={days} layers={[{ name: "Views", values: s.views ?? [], kind: "line", color: "#7ccb9b" }]} />
        </Panel>
      )}
    </div>
  );
}
