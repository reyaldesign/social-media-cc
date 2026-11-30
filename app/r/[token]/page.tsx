import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Growth from "@/app/(app)/growth";
import { fmt } from "@/app/(app)/chart";
import { db } from "@/lib/db";
import { NETWORKS } from "@/lib/metrics";
import { NET_TEXT } from "@/lib/networks";
import { TOKEN_RE, type Snapshot } from "@/lib/report";
import PrintButton from "./print-button";

// Public client report: no login. The token in the URL is the secret.
export const metadata: Metadata = {
  title: "Social media report",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const COLOR: Record<string, string> = {
  facebook: "#1877f2",
  instagram: "#e1306c",
  tiktok: "#111111",
  youtube: "#ff0000",
  linkedin: "#0a66c2",
};

const long = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default async function Report({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // Same answer for malformed, unknown, revoked and expired links, so the page never says which.
  if (!TOKEN_RE.test(token)) notFound();
  const { rows } = await db.query("select snapshot from reports where token=$1 and revoked_at is null and expires_at > now()", [token]);
  if (!rows[0]) notFound();
  const snap = rows[0].snapshot as Snapshot;

  const covered = snap.days.filter((_, i) => snap.networks.some((n) => Object.values(n.series).some((v) => v[i] !== null))).length;
  const generated = snap.generated.slice(0, 10);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Social media report</p>
          <h1 className="text-3xl font-bold tracking-tight">{snap.account}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {long(snap.days[0])} to {long(snap.days[snap.days.length - 1])} · prepared {long(generated)}
          </p>
        </div>
        <PrintButton />
      </header>

      {covered < snap.days.length && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          Daily statistics are available for {covered} of the {snap.days.length} days in this period. Posts cover the full period.
        </p>
      )}

      {snap.networks.map(({ network, series }) => (
        <section key={network} className="space-y-4">
          <h2 className="text-xl font-bold" style={{ color: NET_TEXT[network] }}>
            {NETWORKS[network]}
          </h2>
          <Growth days={snap.days} s={series} />
        </section>
      ))}

      {snap.posts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Top posts</h2>
          <ul className="space-y-3">
            {snap.posts.map((p) => (
              <li key={p.url} className="card flex gap-4 p-4">
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" referrerPolicy="no-referrer" className="h-16 w-16 shrink-0 rounded-xl bg-zinc-100 object-cover" />
                ) : (
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-xs font-semibold text-white"
                    style={{ background: COLOR[p.network] ?? "#71717a" }}
                  >
                    {(NETWORKS[p.network as keyof typeof NETWORKS] ?? p.network).slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs text-zinc-500">
                    <span className="font-semibold" style={{ color: NET_TEXT[p.network] }}>
                      {NETWORKS[p.network as keyof typeof NETWORKS] ?? p.network}
                    </span>
                    {p.kind && <span className="capitalize"> · {p.kind}</span>} · {p.day}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm">{p.caption || <span className="text-zinc-500">No caption</span>}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Views <b className="text-zinc-800">{fmt(p.views)}</b>
                    {p.likes !== null && <> · Likes <b className="text-zinc-800">{fmt(p.likes)}</b></>}
                    {p.comments !== null && <> · Comments <b className="text-zinc-800">{fmt(p.comments)}</b></>}
                    {p.shares !== null && <> · Shares <b className="text-zinc-800">{fmt(p.shares)}</b></>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="border-t border-[#eaeaec] pt-4 text-xs text-zinc-500">Prepared by Reyal Design</footer>
    </main>
  );
}
