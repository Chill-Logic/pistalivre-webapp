import { CollapsibleCard } from "@/components/molecules/collapsible-card";
import { MaintenanceRequestsSection } from "@/components/organisms/maintenance-requests-section";
import { useMaintenanceRequests } from "@/hooks/api/gestao/maintenance-requests/useMaintenanceRequests";

/**
 * "Pedidos em aberto" on top of Frota › Manutenções: every vehicle's open
 * maintenance request, with its actions. Without any it doesn't render (an
 * empty card on top is noise).
 */
export function OpenMaintenanceRequestsCard() {
  const requests = useMaintenanceRequests({ status: "OPEN" });
  const items = requests.data?.items ?? [];
  if (items.length === 0) return null;
  return (
    <CollapsibleCard
      title="Pedidos em aberto"
      count={items.length}
      storageKey="open-maintenance-requests"
      contentClassName="space-y-3"
    >
      <MaintenanceRequestsSection requests={items} showVehicle />
    </CollapsibleCard>
  );
}
