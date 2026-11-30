// Shown while a page's data loads, inside the top bar. Skeleton blocks, not a spinner, so the layout does not jump.
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-5xl space-y-4 p-6">
      <span className="sr-only">Loading</span>
      <div className="h-5 w-48 animate-pulse rounded bg-zinc-200 motion-reduce:animate-none" />
      <div className="h-56 animate-pulse rounded-lg bg-zinc-100 motion-reduce:animate-none" />
      <div className="h-56 animate-pulse rounded-lg bg-zinc-100 motion-reduce:animate-none" />
    </div>
  );
}
