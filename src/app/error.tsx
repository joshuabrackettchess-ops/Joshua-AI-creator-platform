"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-5 text-rose-100">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm">
        {error.message || "The research page could not be loaded."}
      </p>
      <button
        className="mt-4 rounded-lg border border-rose-300/50 px-3 py-2 text-sm"
        onClick={reset}
      >
        Try again
      </button>
    </div>
  );
}
