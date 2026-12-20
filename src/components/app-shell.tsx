import { persistenceMode, sql } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getBusiness, listEnabledModules, listNotifications, refreshAlerts } from "@/lib/platform";
import { logoutAction, setCompanyAction, setLocationAction } from "@/lib/platform-actions";
import { readLocationCookie } from "@/lib/location-cookie";
import { buildNav } from "@/lib/nav";
import { ShellFrame } from "@/components/shell-frame";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    return <>{children}</>;
  }

  await refreshAlerts(user.company_id).catch(() => undefined);
  const [business, enabledList, notifications, locations, locationId] = await Promise.all([
    getBusiness(user.company_id),
    listEnabledModules(user.company_id),
    listNotifications(user.company_id),
    sql<{ id: number; name: string }>(
      "select id, name from locations where company_id = $1 order by name",
      [user.company_id],
    ),
    readLocationCookie(),
  ]);
  const enabled = new Set(enabledList);
  enabled.add("dashboard");
  const unread = notifications.filter((item) => !item.read_at).length;
  const mode = persistenceMode();
  const theme = business?.theme === "dark" ? "dark" : "light";

  return (
    <ShellFrame
      businessName={business?.name ?? "Business"}
      logoUrl={business?.logo_url ?? null}
      userName={user.name}
      userRole={user.role}
      unread={unread}
      locations={locations}
      locationId={locationId}
      companies={business ? [{ id: business.id, name: business.name }] : []}
      companyId={user.company_id}
      sections={buildNav(enabled)}
      theme={theme}
      persistence={mode === "local" ? "local relational database" : mode}
      logout={logoutAction}
      setLocation={setLocationAction}
      setCompany={setCompanyAction}
    >
      {children}
    </ShellFrame>
  );
}
