"use client"; // Error boundaries must be Client Components

// What staff see if a page fails to load (for example the database is down). No technical detail is shown.
export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md p-10 text-center">
      <h1 className="text-lg font-bold">This page could not load</h1>
      <p className="mt-2 text-sm text-zinc-600">Your data is safe. Try again, and if it keeps happening, tell whoever runs the dashboard.</p>
      <button onClick={() => retry()} className="btn mt-4">
        Try again
      </button>
    </div>
  );
}
