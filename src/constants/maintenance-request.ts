import type { MaintenanceRequestKind } from "@/types/maintenance-request";
import type { MaintenanceRule } from "@/types/rental";

/** What each kind of request means, for the team (vehicle/rental screens). */
export const STAFF_REQUEST_KIND_HELP: Record<MaintenanceRequestKind, string> = {
  PREVENTIVE: "Preventiva: a revisão por km está chegando e precisa ser agendada.",
  CORRECTIVE: "Corretiva: algo quebrou ou deu problema.",
};

/**
 * The same, for the renter in the portal. On "cliente cuida do óleo" the
 * corrective one says it is on him (that is what his contract says).
 */
export function portalRequestKindHelp(
  rule: MaintenanceRule,
): Record<MaintenanceRequestKind, string> {
  return {
    PREVENTIVE:
      "Preventiva: a revisão por km está chegando (ex.: perto dos 5.000 km)? Peça antes e a equipe agenda com você.",
    CORRECTIVE:
      rule === "CUSTOMER_OIL"
        ? "Corretiva: algo quebrou ou deu problema (ex.: bateu e quebrou o guidom). Pelo seu contrato, o conserto é por sua conta."
        : "Corretiva: algo quebrou ou deu problema (ex.: bateu e quebrou o guidom).",
  };
}
