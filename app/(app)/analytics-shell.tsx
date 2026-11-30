"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { lastDays, NETWORKS, type Network } from "@/lib/common";
import LinkPending from "./link-pending";
import { NetIcon } from "./net-icons";
import { Logo } from "./switcher";

const PERIODS = [7, 30, 90];

// posts and reels stored per network and period length
export type Counts = Record<string, { posts: Record<number, number>; reels: Record<number, number> }>;

type Tab = "overview" | "posts" | "reels" | "summary";

const tabHref = (tab: Tab, network: string | undefined, days: number) => {
  if (tab === "summary" || !network) return `/summary?days=${days}`;
  if (tab === "posts") return `/posts?n=${network}&days=${days}`;
  if (tab === "reels") return `/posts?n=${network}&kind=reel&days=${days}`;
  return `/?n=${network}&days=${days}`;
};

const long = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// The Metricool analytics frame: network list on the left, tabs and period on top, page content below.
// It lives in a layout, so it stays on screen while only the content area changes between tabs, networks and periods.
// What is active comes from the URL, read here on the client, so a click updates it at once.
export default function AnalyticsShell({
  account,
  networks,
  counts,
  children,
}: {
  account: { name: string; image: string | null } | null;
  networks: Network[];
  counts: Counts;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const params = useSearchParams();

  const network = networks.find((x) => x === params.get("n")) ?? networks[0];
  const days = PERIODS.includes(Number(params.get("days"))) ? Number(params.get("days")) : 30;
  const tab: Tab = path.startsWith("/summary")
    ? "summary"
    : path.startsWith("/posts")
      ? params.get("kind") === "reel" && network === "instagram"
        ? "reels"
        : "posts"
      : "overview";

  const range = lastDays(days);
  // Show Posts and Reels only when this network has some in the period (the open tab always stays).
  const c = network ? counts[network] : undefined;
  const tabs: [Tab, string][] = [["overview", "Page overview"]];
  if ((c?.posts[days] ?? 0) > 0 || tab === "posts") tabs.push(["posts", "Posts"]);
  if (network === "instagram" && ((c?.reels[days] ?? 0) > 0 || tab === "reels")) tabs.push(["reels", "Reels"]);
  const anchor = tab === "reels" ? "posts" : tab;

  // Metricool lists networks alphabetically.
  const sorted = [...networks].sort((a, b) => NETWORKS[a].localeCompare(NETWORKS[b]));
  const row = (active: boolean) =>
    `flex items-center gap-4 rounded-lg px-4 py-3 text-[15px] font-medium ${active ? "bg-[var(--brand)] text-white" : "text-zinc-800 hover:bg-zinc-100"}`;
  // prefetch: load a link's page ahead of the click, so switching tabs is instant.
  const netLink = (n: Network) => tabHref(anchor === "summary" ? "overview" : anchor, n, days);

  return (
    <div className="md:flex">
      <nav aria-label="Networks" className="no-print hidden w-64 shrink-0 border-r border-[var(--line)] p-3 md:block md:min-h-[calc(100vh-3.5rem)]">
        <Link href={`/summary?days=${days}`} prefetch aria-current={tab === "summary" ? "page" : undefined} className={row(tab === "summary")}>
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 3h6v3H9zM7 4.5H5v16h14v-16h-2M9 11h6M9 15h6" />
          </svg>
          Summary
          <LinkPending />
        </Link>
        <div className="mt-2 space-y-1">
          {sorted.map((n) => (
            <Link key={n} href={netLink(n)} prefetch aria-current={tab !== "summary" && n === network ? "page" : undefined} className={row(tab !== "summary" && n === network)}>
              <NetIcon network={n} className="h-6 w-6 shrink-0" />
              <span className="flex-1 truncate">{NETWORKS[n]}</span>
              <LinkPending />
              {account && <Logo a={account} size={24} round />}
            </Link>
          ))}
          {networks.length === 0 && <p className="px-3 text-xs text-zinc-600">No networks with data yet.</p>}
        </div>
        <div className="mt-5 text-center">
          <Link href="/settings" className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 px-4 py-1.5 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50">
            <span className="text-lg leading-none" aria-hidden="true">+</span> More connections
          </Link>
        </div>
        <div className="mt-8 space-y-1 border-t border-[var(--line)] pt-3 text-[14px] font-medium text-zinc-600">
          <Link href="/reports" className="block rounded-lg px-4 py-2 hover:bg-zinc-100">Reports</Link>
          <Link href="/settings" className="block rounded-lg px-4 py-2 hover:bg-zinc-100">Brand settings</Link>
        </div>
      </nav>

      <div className="min-w-0 flex-1 px-4 pb-12 md:px-6">
        {/* Phones: networks as a scrolling row instead of the sidebar */}
        <nav aria-label="Networks" className="no-print -mx-4 flex gap-2 overflow-x-auto px-4 pt-3 md:hidden">
          <Link href={`/summary?days=${days}`} prefetch aria-current={tab === "summary" ? "page" : undefined} className={`flex shrink-0 items-center rounded-full border px-4 py-2 text-xs font-bold ${tab === "summary" ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-[var(--line)]"}`}>
            Summary
            <LinkPending />
          </Link>
          {networks.map((n) => (
            <Link key={n} href={netLink(n)} prefetch aria-current={tab !== "summary" && n === network ? "page" : undefined} className={`flex shrink-0 items-center rounded-full border px-4 py-2 text-xs font-bold ${tab !== "summary" && n === network ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-[var(--line)]"}`}>
              {NETWORKS[n]}
              <LinkPending />
            </Link>
          ))}
        </nav>

        <div className="no-print flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] pt-4">
          <nav aria-label="Sections" className="flex gap-5">
            {tab === "summary" ? (
              <span aria-current="page" className="border-b-2 border-[var(--brand)] pb-2 text-[11px] font-extrabold uppercase tracking-wide text-[var(--brand)]">All brands</span>
            ) : (
              tabs.map(([t, label]) => (
                <Link
                  key={t}
                  href={tabHref(t, network, days)}
                  prefetch
                  aria-current={t === tab ? "page" : undefined}
                  className={`inline-flex items-center py-2 text-[11px] font-extrabold uppercase tracking-wide ${t === tab ? "border-b-2 border-[var(--brand)] text-[var(--brand)]" : "text-zinc-600 hover:text-zinc-900"}`}
                >
                  {label}
                  <LinkPending />
                </Link>
              ))
            )}
          </nav>
          <div className="pb-2" role="group" aria-label="Main period">
            <div className="text-[10px] font-bold text-zinc-600" aria-hidden="true">Main period</div>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--line)] px-2.5 py-1 text-xs">
              <span className="font-semibold text-zinc-700" suppressHydrationWarning>
                {long(range[0])} - {long(range[range.length - 1])}
              </span>
              <span className="flex gap-1">
                {PERIODS.map((p) => (
                  <Link
                    key={p}
                    href={tabHref(tab, network, p)}
                    prefetch
                    aria-current={p === days ? "true" : undefined}
                    className={`inline-flex items-center rounded-md px-2.5 py-1 font-bold ${p === days ? "bg-[var(--brand)] text-white" : "text-zinc-600 hover:bg-zinc-100"}`}
                  >
                    {p}d<span className="sr-only"> days</span>
                    <LinkPending />
                  </Link>
                ))}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-5">{children}</div>
      </div>
    </div>
  );
}
