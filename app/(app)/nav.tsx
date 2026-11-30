"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LinkPending from "./link-pending";

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const items = [
  { href: "/", label: "Analytics", match: ["/", "/posts", "/summary"], icon: icon("M4 20V10M10 20V4M16 20v-7M22 20H2") },
  { href: "/reports", label: "Reporting", match: ["/reports"], icon: icon("M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6") },
  { href: "/assistant", label: "Assistant", match: ["/assistant"], icon: icon("M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z") },
  { href: "/settings", label: "Settings", match: ["/settings"], icon: icon("M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0M14 4v4M6 10v4M16 16v4") },
];

// The dark Metricool-style top navigation. Labels hide on narrow screens so it never wraps.
export default function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {items.map((i) => {
        const active = i.match.some((m) => (m === "/" ? path === "/" : path.startsWith(m)));
        return (
          <Link
            key={i.href}
            href={i.href}
            prefetch
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 rounded-lg px-2 py-2 text-[13px] font-semibold sm:px-3 ${active ? "bg-[var(--brand-3)] text-white" : "text-white/75 hover:bg-[var(--brand-2)] hover:text-white"}`}
          >
            {i.icon}
            <span className="sr-only lg:not-sr-only">{i.label}</span>
            <LinkPending />
          </Link>
        );
      })}
    </nav>
  );
}
