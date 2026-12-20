"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm">{error.message || "The page could not be loaded."}</p>
      <button
        className="mt-4 rounded-lg border border-red-300 px-3 py-2 text-sm"
        onClick={reset}
      >
        Try again
      </button>
    </div>
  );
}
