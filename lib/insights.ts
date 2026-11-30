import { db } from "@/lib/db";
import { first, getSeries, last, lastDays, networksWithData, sum } from "@/lib/metrics";

// Analysis the assistant reads instead of calculating itself. Every function returns small, plain
// objects with the sample size next to each number, so a recommendation can say how much it rests on.

type P = {
  network: string;
  kind: string;
  ts: string; // naive local time of the brand: YYYY-MM-DDTHH:MM:SS
  caption: string;
  url: string;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYPARTS: [string, (h: number) => boolean][] = [
  ["morning 5-11", (h) => h >= 5 && h <= 11],
  ["afternoon 12-16", (h) => h >= 12 && h <= 16],
  ["evening 17-21", (h) => h >= 17 && h <= 21],
  ["night 22-4", (h) => h >= 22 || h <= 4],
];

const r1 = (n: number | null) => (n === null || Number.isNaN(n) ? null : Math.round(n * 10) / 10);
const r0 = (n: number | null) => (n === null || Number.isNaN(n) ? null : Math.round(n));
const nums = (v: (number | null)[]) => v.filter((x): x is number => x !== null);
const mean = (v: (number | null)[]) => {
  const a = nums(v);
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
};
const median = (v: (number | null)[]) => {
  const a = nums(v).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};
const inter = (p: P) => (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0) + (p.saves ?? 0);
// Interactions per 100 people reached, over the posts that report reach.
const engagement = (ps: P[]) => {
  const withReach = ps.filter((p) => p.reach !== null && p.reach > 0);
  const reach = withReach.reduce((a, p) => a + (p.reach ?? 0), 0);
  return reach > 0 ? r1((withReach.reduce((a, p) => a + inter(p), 0) / reach) * 100) : null;
};
const sample = (n: number) => (n < 5 ? "very small (under 5): treat as a hint only" : n < 10 ? "small (5 to 9): be cautious" : "usable (10 or more)");
const when = (ts: string) => new Date(ts + "Z"); // read the naive local time as-is, so weekday and hour stay the brand's own
const group = <T>(items: T[], key: (t: T) => string) => {
  const m = new Map<string, T[]>();
  for (const i of items) (m.get(key(i)) ?? m.set(key(i), []).get(key(i))!).push(i);
  return m;
};

async function loadPosts(accountId: number, since: string, network?: string): Promise<P[]> {
  const { rows } = await db.query<P>(
    `select network, coalesce(kind,'post') as kind, to_char(published_at,'YYYY-MM-DD"T"HH24:MI:SS') as ts,
            caption, url, views, reach, likes, comments, shares, saves
       from posts where account_id=$1 and published_at >= $2::date and ($3::text is null or network=$3)
      order by published_at desc`,
    [accountId, since, network ?? null],
  );
  return rows;
}

const since = (days: number) => lastDays(days)[0];

// What exists for this account, and what the assistant cannot see. Read this before recommending.
export async function dataCoverage(accountId: number) {
  const [{ rows: a }, { rows: m }, { rows: p }] = await Promise.all([
    db.query("select name, niche, tt, ig, yt, hashtags from accounts where id=$1", [accountId]),
    db.query(
      `select network, to_char(min(day),'YYYY-MM-DD') first_day, to_char(max(day),'YYYY-MM-DD') last_day, count(distinct day)::int days_with_data
         from metrics where account_id=$1 group by network order by network`,
      [accountId],
    ),
    db.query(
      `select network, coalesce(kind,'post') kind, count(*)::int posts, to_char(min(published_at),'YYYY-MM-DD') oldest, to_char(max(published_at),'YYYY-MM-DD') newest
         from posts where account_id=$1 group by network, kind order by network, kind`,
      [accountId],
    ),
  ]);
  // A network with daily statistics but no stored posts has post-level data we simply do not load.
  // That is not the same as the account not posting there.
  const withPosts = new Set(p.map((r) => r.network as string));
  const noPostDetail = m.map((r) => r.network as string).filter((n) => !withPosts.has(n));
  return {
    today: lastDays(1)[0],
    account: a[0],
    daily_statistics: m,
    posts: p,
    networks_without_post_details: noPostDetail.length
      ? {
          networks: noPostDetail,
          warning:
            "Post-level data is NOT loaded for these networks, so zero stored posts does not mean the account does not post there. Use content_published from network_comparison or get_overview to see how much it publishes, and say that post-level detail is missing.",
        }
      : null,
    not_available: [
      "audience demographics (age, gender, country)",
      "paid ads and promoted posts",
      "competitor data and hashtag tracking",
      "stories",
      "full captions (only the first line, about 110 characters, is stored)",
      "post images and video content",
      "Pinterest and Google Business",
    ],
    notes: [
      "Daily statistics usually cover about 30 days. Posts cover up to 90 days.",
      "Post times are the brand's own local time.",
      "Instagram gives no follower gains or losses for accounts under 100 followers. YouTube posts have no reach. TikTok visits are profile views. LinkedIn visits are page impressions.",
    ],
  };
}

// One row per network: how the account is doing and how it posts, side by side.
export async function networkComparison(accountId: number, days: number) {
  const period = lastDays(days);
  const out = [];
  for (const network of await networksWithData(accountId)) {
    const [s, posts] = await Promise.all([getSeries(accountId, network, period), loadPosts(accountId, period[0], network)]);
    const f0 = first(s.followers);
    const f1 = last(s.followers);
    const lastPost = posts[0]?.ts.slice(0, 10) ?? null;
    out.push({
      network,
      followers_now: f1,
      followers_change: f0 !== null && f1 !== null ? f1 - f0 : null,
      followers_change_pct: f0 && f1 !== null ? r1(((f1 - f0) / f0) * 100) : null,
      views_total: s.views ? sum(s.views) : null,
      page_visits: s.visits ? sum(s.visits) : null,
      content_published_daily_stats: s.posts ? sum(s.posts) : null,
      posts_stored: posts.length,
      posts_per_week: r1(posts.length / (days / 7)),
      avg_views_per_post: r0(mean(posts.map((p) => p.views))),
      engagement_pct: engagement(posts),
      last_post_date: lastPost,
      days_since_last_post: lastPost ? Math.round((Date.parse(period[period.length - 1]) - Date.parse(lastPost)) / 864e5) : null,
      post_sample: sample(posts.length),
    });
  }
  return { period: `${period[0]} to ${period[period.length - 1]}`, networks: out };
}

// Which formats earn more: per network and type, the count, average and median views, and engagement.
export async function comparePostTypes(accountId: number, days: number, network?: string) {
  const posts = await loadPosts(accountId, since(days), network);
  const out = [];
  for (const [net, ps] of group(posts, (p) => p.network)) {
    const totalViews = ps.reduce((a, p) => a + (p.views ?? 0), 0);
    const types = [...group(ps, (p) => p.kind)].map(([kind, g]) => ({
      kind,
      posts: g.length,
      share_of_posts_pct: r0((g.length / ps.length) * 100),
      share_of_views_pct: totalViews ? r0((g.reduce((a, p) => a + (p.views ?? 0), 0) / totalViews) * 100) : null,
      avg_views: r0(mean(g.map((p) => p.views))),
      median_views: r0(median(g.map((p) => p.views))),
      avg_reach: r0(mean(g.map((p) => p.reach))),
      avg_interactions: r1(mean(g.map(inter))),
      engagement_pct: engagement(g),
      sample: sample(g.length),
    }));
    types.sort((x, y) => (y.avg_views ?? 0) - (x.avg_views ?? 0));
    out.push({ network: net, total_posts: ps.length, types });
  }
  return { since: since(days), networks: out };
}

// When the account posts and when its posts did best. Slots with few posts are flagged.
export async function postingPattern(accountId: number, days: number, network?: string) {
  const start = since(days);
  const posts = await loadPosts(accountId, start, network);
  const today = lastDays(1)[0];
  const out = [];
  for (const [net, ps] of group(posts, (p) => p.network)) {
    const dates = [...new Set(ps.map((p) => p.ts.slice(0, 10)))].sort();
    let longest = 0;
    for (let i = 1; i < dates.length; i++) longest = Math.max(longest, Math.round((Date.parse(dates[i]) - Date.parse(dates[i - 1])) / 864e5));
    const slot = (label: string, g: P[]) => ({ slot: label, posts: g.length, avg_views: r0(mean(g.map((p) => p.views))), avg_interactions: r1(mean(g.map(inter))) });
    out.push({
      network: net,
      posts: ps.length,
      posts_per_week: r1(ps.length / (days / 7)),
      days_with_a_post: dates.length,
      longest_gap_between_posting_days: longest,
      days_since_last_post: Math.round((Date.parse(today) - Date.parse(dates[dates.length - 1])) / 864e5),
      by_weekday: WEEKDAYS.map((d, i) => slot(d, ps.filter((p) => when(p.ts).getUTCDay() === i))).filter((s) => s.posts > 0),
      by_time_of_day: DAYPARTS.map(([label, test]) => slot(label, ps.filter((p) => test(when(p.ts).getUTCHours())))).filter((s) => s.posts > 0),
      note: "Slot averages rest on the posts in that slot. A slot with 1 or 2 posts is a hint, not a pattern.",
      sample: sample(ps.length),
    });
  }
  return { since: start, networks: out };
}

export type PostMetric = "views" | "reach" | "likes" | "comments" | "shares" | "saves" | "interactions";

// The strongest and weakest posts by a metric, with enough detail to spot what they share.
export async function bestAndWorst(accountId: number, days: number, metric: PostMetric, limit: number, network?: string) {
  const posts = await loadPosts(accountId, since(days), network);
  const value = (p: P) => (metric === "interactions" ? inter(p) : p[metric]);
  const out = [];
  for (const [net, ps] of group(posts, (p) => p.network)) {
    const ranked = ps.filter((p) => value(p) !== null).sort((a, b) => (value(b) as number) - (value(a) as number));
    const med = median(ranked.map(value));
    const card = (p: P) => ({
      kind: p.kind,
      date: p.ts.slice(0, 10),
      weekday: WEEKDAYS[when(p.ts).getUTCDay()],
      hour: when(p.ts).getUTCHours(),
      caption: p.caption.slice(0, 110),
      first_line_length: p.caption.length,
      hashtags_in_first_line: (p.caption.match(/#\w+/g) ?? []).length,
      asks_a_question: p.caption.includes("?"),
      [metric]: value(p),
      times_the_median: med ? r1((value(p) as number) / med) : null,
      views: p.views,
      reach: p.reach,
      interactions: inter(p),
      url: p.url,
    });
    const n = Math.min(limit, Math.floor(ranked.length / 2));
    out.push({
      network: net,
      posts_ranked: ranked.length,
      median: r0(med),
      best: ranked.slice(0, limit).map(card),
      weakest: n > 0 ? ranked.slice(-n).reverse().map(card) : [],
      sample: sample(ranked.length),
    });
  }
  return { since: since(days), ranked_by: metric, networks: out };
}

// Week by week: did the account move, and when did it change?
export async function trendBreakdown(accountId: number, network: string, days: number) {
  const period = lastDays(days);
  const s = await getSeries(accountId, network as never, period);
  const weeks = [];
  for (let i = 0; i < period.length; i += 7) {
    const idx = period.slice(i, i + 7).map((_, k) => i + k);
    const pick = (m: string) => idx.map((k) => s[m]?.[k] ?? null);
    const f = nums(pick("followers"));
    weeks.push({
      from: period[idx[0]],
      to: period[idx[idx.length - 1]],
      days: idx.length,
      followers_end: f.length ? f[f.length - 1] : null,
      followers_change: f.length > 1 ? f[f.length - 1] - f[0] : null,
      views: s.views ? sum(pick("views")) : null,
      page_visits: s.visits ? sum(pick("visits")) : null,
      content_published: s.posts ? sum(pick("posts")) : null,
      followers_gained: s.gained ? sum(pick("gained")) : null,
      followers_lost: s.lost ? sum(pick("lost")) : null,
    });
  }
  const half = Math.floor(period.length / 2);
  const part = (m: string, from: number, to: number) => (s[m] ? sum(s[m].slice(from, to)) : null);
  return {
    network,
    period: `${period[0]} to ${period[period.length - 1]}`,
    weeks,
    first_half_vs_second_half: {
      views: [part("views", 0, half), part("views", half, period.length)],
      content_published: [part("posts", 0, half), part("posts", half, period.length)],
    },
    note: "Weeks are blocks of 7 days from the start of the period. The last block may be shorter.",
  };
}

// How this account compares with the other brands we manage, on the same network.
// Compared per follower where it matters, because brands differ a lot in size.
export async function peerBenchmark(accountId: number, days: number, network?: string) {
  const start = since(days);
  const { rows } = await db.query(
    `select p.account_id, a.name, p.network, count(*)::int posts, avg(p.views) avg_views,
            sum(coalesce(p.likes,0)+coalesce(p.comments,0)+coalesce(p.shares,0)+coalesce(p.saves,0)) filter (where p.reach > 0) inter,
            sum(p.reach) filter (where p.reach > 0) reach,
            (select value from metrics m where m.account_id=p.account_id and m.network=p.network and m.metric='followers' order by m.day desc limit 1) followers
       from posts p join accounts a on a.id = p.account_id
      where p.published_at >= $1::date and ($2::text is null or p.network=$2)
      group by p.account_id, a.name, p.network`,
    [start, network ?? null],
  );
  const weeks = days / 7;
  const rowsOf = rows.map((r) => ({
    id: r.account_id as number,
    network: r.network as string,
    posts: r.posts as number,
    posts_per_week: r.posts / weeks,
    avg_views: r.avg_views === null ? null : Number(r.avg_views),
    views_per_follower: r.avg_views !== null && r.followers > 0 ? Number(r.avg_views) / Number(r.followers) : null,
    engagement_pct: r.reach > 0 ? (Number(r.inter) / Number(r.reach)) * 100 : null,
    followers: r.followers === null ? null : Number(r.followers),
  }));
  const out = [];
  for (const mine of rowsOf.filter((r) => r.id === accountId)) {
    const peers = rowsOf.filter((r) => r.id !== accountId && r.network === mine.network && r.posts >= 3);
    const compare = (key: "posts_per_week" | "avg_views" | "views_per_follower" | "engagement_pct" | "followers") => {
      const mv = mine[key];
      const pv = peers.map((p) => p[key]).filter((x): x is number => x !== null);
      return {
        this_account: key === "posts_per_week" || key === "views_per_follower" || key === "engagement_pct" ? r1(mv) : r0(mv),
        peer_median: key === "views_per_follower" ? r1(median(pv)) : r0(median(pv)),
        peers_with_lower_value_pct: mv !== null && pv.length ? r0((pv.filter((x) => x < mv).length / pv.length) * 100) : null,
      };
    };
    out.push({
      network: mine.network,
      this_account_posts: mine.posts,
      peers_compared: peers.length,
      posts_per_week: compare("posts_per_week"),
      avg_views_per_post: compare("avg_views"),
      avg_views_per_follower: compare("views_per_follower"),
      engagement_pct: compare("engagement_pct"),
      followers: compare("followers"),
      sample: peers.length < 5 ? "few peers on this network: be cautious" : "usable",
    });
  }
  return { since: start, note: "Peers are the other brands we manage with at least 3 posts on the same network. Brands differ in size, so prefer views per follower to raw views.", networks: out };
}

// A flexible post list, for questions the other tools do not answer.
export async function listPosts(accountId: number, opts: { days: number; network?: string; kind?: string; sort: PostMetric | "date"; order: "desc" | "asc"; limit: number }) {
  const posts = (await loadPosts(accountId, since(opts.days), opts.network)).filter((p) => !opts.kind || p.kind === opts.kind);
  const value = (p: P) => (opts.sort === "date" ? Date.parse(p.ts + "Z") : opts.sort === "interactions" ? inter(p) : p[opts.sort]);
  const sorted = posts.filter((p) => value(p) !== null).sort((a, b) => ((value(a) as number) - (value(b) as number)) * (opts.order === "asc" ? 1 : -1));
  return {
    since: since(opts.days),
    matching_posts: sorted.length,
    sorted_by: `${opts.sort} ${opts.order}`,
    posts: sorted.slice(0, opts.limit).map((p) => ({
      network: p.network,
      kind: p.kind,
      date: p.ts.slice(0, 10),
      weekday: WEEKDAYS[when(p.ts).getUTCDay()],
      hour: when(p.ts).getUTCHours(),
      caption: p.caption.slice(0, 110),
      views: p.views,
      reach: p.reach,
      likes: p.likes,
      comments: p.comments,
      shares: p.shares,
      saves: p.saves,
      url: p.url,
    })),
  };
}
