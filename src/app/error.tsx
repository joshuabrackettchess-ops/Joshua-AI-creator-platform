"use client";

export default function ErrorState({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="panel error-state">
      <h1>The lantern flickered</h1>
      <p className="muted">Something went wrong while opening this page.</p>
      <button className="primary-btn" type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
