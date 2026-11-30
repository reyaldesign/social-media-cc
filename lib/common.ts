// Shared by server and client code, so no database imports here.
export const NETWORKS = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
} as const;
export type Network = keyof typeof NETWORKS;

const iso = (d: Date) => d.toISOString().slice(0, 10);

// The last `days` calendar days ending today (UTC), oldest first.
export function lastDays(days: number) {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) out.push(iso(new Date(Date.now() - i * 864e5)));
  return out;
}
