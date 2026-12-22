import { PageHeader, Panel, EmptyState } from "@/components/ui";
import { requireCompanyId } from "@/lib/actions";
import { listNotifications, markNotificationsRead } from "@/lib/platform";
import { when } from "@/lib/format";

export default async function NotificationsPage() {
  const companyId = await requireCompanyId();
  const notifications = await listNotifications(companyId);
  await markNotificationsRead(companyId);
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Notifications"
        description="Stock, deliveries, and invoices that need a decision."
      />
      <Panel>
        {notifications.length === 0 ? (
          <EmptyState title="You’re caught up" body="Alerts appear here when stock is low or invoices are overdue." />
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {notifications.map((item) => (
              <li key={item.id} className="py-4">
                <p className="font-serif text-2xl">{item.title}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {item.body} · {when(item.created_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
