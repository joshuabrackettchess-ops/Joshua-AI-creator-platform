import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        That record is missing or belongs to another company.
      </p>
      <Link href="/" className="mt-4 inline-block text-[var(--accent)] underline">
        Back to dashboard
      </Link>
    </div>
  );
}
