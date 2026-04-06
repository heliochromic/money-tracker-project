import { AppShell } from "@/components/app-shell";
import { HomeSidebar } from "@/features/home/components/home-sidebar";
import { HomeFeature } from "@/features/home";
import { usePanelCopy } from "@/hooks/use-panel-copy";

export function HomePage() {
  const copy = usePanelCopy();
  return (
    <AppShell
      aside={<HomeSidebar />}
      title={copy.title}
      variant="dashboard"
    >
      <HomeFeature />
    </AppShell>
  );
}
