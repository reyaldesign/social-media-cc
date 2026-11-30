import Link from "next/link";
import type { PostRow } from "@/lib/posts";
import { fmt } from "./chart";

type Avg = Record<string, number | null>;

const COLS = [
  ["views", "Views"],
  ["reach", "Reach"],
  ["likes", "Likes"],
  ["comments", "Comments"],
  ["shares", "Shares"],
  ["saves", "Saves"],
] as const;

// "List of posts" table. With `avg` each row gets an Audit toggle; with `sortHref` the headers sort.
export default function PostsTable({
  rows,
  avg,
  sort,
  sortHref,
  color,
  caption,
}: {
  rows: PostRow[];
  avg?: Avg;
  sort?: string;
  sortHref?: (key: string) => string;
  color: string;
  caption: string;
}) {
  const show = COLS.filter(([k]) => rows.some((r) => r[k] !== null));
  const th = "px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-zinc-600";
  const head = (key: string, label: string, right = true) => (
    <th scope="col" aria-sort={sortHref && sort === key ? "descending" : undefined} className={`${th} ${right ? "text-right" : ""}`}>
      {sortHref ? (
        <Link href={sortHref(key)} className={`-my-2 inline-block py-2 ${sort === key ? "text-[var(--brand)]" : "hover:text-zinc-900"}`}>
          {label}
          {sort === key ? " ↓" : ""}
          <span className="sr-only">, sort highest first</span>
        </Link>
      ) : (
        label
      )}
    </th>
  );

  return (
    // relative: screen-reader-only text is absolutely positioned and would otherwise escape this scroller and widen the page.
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-[var(--line)] bg-zinc-50">
          <tr>
            <th scope="col" className={th}>
              Post
            </th>
            <th scope="col" className={th}>
              Type
            </th>
            {head("date", "Date", false)}
            {show.map(([k, l]) => head(k, l))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--line)]">
          {rows.map((p) => (
            <tr key={p.url} className="align-top">
              <td className="max-w-md px-3 py-3">
                <div className="flex gap-3">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded-md bg-zinc-100 object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white" style={{ background: color }} aria-hidden="true">
                      {p.network.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 py-1 font-semibold hover:underline">
                      {p.caption || <span className="font-normal text-zinc-500">No caption</span>}
                      <span className="sr-only"> (opens the post in a new tab)</span>
                    </a>
                    {avg && (
                      <details className="mt-1 text-xs">
                        <summary className="inline-block cursor-pointer py-1 font-semibold text-[var(--brand-3)]">Audit</summary>
                        <ul className="mt-1 space-y-0.5 text-zinc-700">
                          {show
                            .filter(([k]) => p[k] !== null && avg[k] != null)
                            .map(([k, l]) => {
                              const mean = Number(avg[k]);
                              const delta = mean > 0 ? Math.round(((p[k]! - mean) / mean) * 100) : null;
                              return (
                                <li key={k}>
                                  {l}: <b>{fmt(p[k])}</b> vs avg {fmt(Math.round(mean * 10) / 10)}
                                  {delta !== null && (
                                    <span className={delta >= 0 ? " font-bold text-green-800" : " font-bold text-red-700"}>
                                      {" "}
                                      {delta >= 0 ? "+" : ""}
                                      {delta}%
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                        </ul>
                      </details>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-3 py-3 capitalize text-zinc-700">{p.kind ?? "post"}</td>
              <td className="whitespace-nowrap px-3 py-3 text-zinc-700">{p.label}</td>
              {show.map(([k]) => (
                <td key={k} className="px-3 py-3 text-right tabular-nums">
                  {fmt(p[k])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
