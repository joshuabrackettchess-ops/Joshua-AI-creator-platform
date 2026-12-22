import Link from "next/link";

export function EmptyState({
  title,
  body,
  href = "/",
  action = "Browse games",
}: {
  title: string;
  body: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="panel empty-state">
      <h2>{title}</h2>
      <p className="muted">{body}</p>
      <p>
        <Link className="primary-btn" href={href}>
          {action}
        </Link>
      </p>
    </div>
  );
}
