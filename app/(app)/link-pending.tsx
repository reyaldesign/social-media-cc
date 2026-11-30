"use client";

import { useLinkStatus } from "next/link";

// Place inside a <Link>. While that link's page is loading it shows a small pulsing dot,
// so a click gets an immediate answer without blanking the page.
export default function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden="true" className="ml-1 inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-current opacity-70 motion-reduce:animate-none" /> : null;
}
