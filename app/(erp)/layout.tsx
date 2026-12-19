import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDbConfig } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { getAllowedModulesForRole } from "@/lib/rbac";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function ErpLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  const cfg = getDbConfig();
  const appSettings = getAppSettings();
  const allowedModules = await getAllowedModulesForRole(user.roleId);
  return (
    <AppShell
      user={user}
      dbDriver={cfg.driver}
      currencyCode={appSettings.currencyCode}
      allowedModules={allowedModules}
    >
      {children}
    </AppShell>
  );
}
