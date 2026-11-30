import { db } from "@/lib/db";

export type PostRow = {
  network: string;
  kind: string | null;
  day: string; // YYYY-MM-DD
  label: string; // Mon DD, YYYY
  caption: string;
  url: string;
  image: string | null;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
};

const COLS = `network, kind, to_char(published_at,'YYYY-MM-DD') as day, to_char(published_at,'Mon DD, YYYY') as label,
  caption, url, image, views, reach, likes, comments, shares, saves`;

export async function getPosts(accountId: number, network: string, since: string): Promise<PostRow[]> {
  const { rows } = await db.query<PostRow>(
    `select ${COLS} from posts where account_id=$1 and network=$2 and published_at >= $3::date order by published_at desc`,
    [accountId, network, since],
  );
  return rows;
}

// Instagram keeps reels on their own tab, like Metricool does.
export const isReel = (p: { kind: string | null }) => p.kind === "reel";
