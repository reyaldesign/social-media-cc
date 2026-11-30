// Shown inside the analytics frame while a page's content loads. The sidebar, tabs and period box stay where they are.
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="space-y-4">
      <span className="sr-only">Loading</span>
      <div className="h-5 w-56 animate-pulse rounded bg-zinc-200 motion-reduce:animate-none" />
      <div className="h-64 animate-pulse rounded-lg bg-zinc-100 motion-reduce:animate-none" />
      <div className="h-40 animate-pulse rounded-lg bg-zinc-100 motion-reduce:animate-none" />
    </div>
  );
}
