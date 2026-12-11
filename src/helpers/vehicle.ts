import type { Vehicle, VehicleStatus } from "@/types/vehicle";
import { formatDate, formatMileage } from "@/utils/format";

/**
 * The active rental is the source of truth for "rented": old rows may still
 * say AVAILABLE while a rental is running.
 */
export function effectiveVehicleStatus(vehicle: Vehicle): VehicleStatus {
  return vehicle.activeRental ? "RENTED" : vehicle.status;
}

/** "Fiat Toro Volcano" */
export function vehicleName(vehicle: {
  brand: { name: string };
  model: { name: string };
}) {
  return `${vehicle.brand.name} ${vehicle.model.name}`;
}

const SOURCE_LABEL = {
  REIMBURSEMENT: "no pedido de reembolso",
  MAINTENANCE_REQUEST: "no pedido de manutenção",
} as const;

/** "36.804 km informado · não conferido" and its explanation (null = nothing open above the km). */
export function reportedMileageText(reported: Vehicle["reportedMileage"]) {
  if (!reported) return null;
  return {
    text: `${formatMileage(reported.mileage)} informado · não conferido`,
    hint: `Informado pelo cliente ${SOURCE_LABEL[reported.source]} em ${formatDate(reported.at)}. Vira o km do veículo quando o pedido é aprovado como manutenção.`,
  };
}
