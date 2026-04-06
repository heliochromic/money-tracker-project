import { DashboardOverview } from "@/features/home/components/dashboard-overview";
import { useDashboardView } from "@/features/home/hooks/use-dashboard-view";

export function HomeFeature() {
  const dashboard = useDashboardView();
  return <DashboardOverview {...dashboard} />;
}
