import { Box } from "@/components/atoms/box";
import { Text } from "@/components/atoms/text";
import type { Vehicle } from "@/types/vehicle";
import { reportedMileageText } from "@/helpers/vehicle";
import { formatMileage } from "@/utils/format";

type VehicleMileageProps = {
  vehicle: Pick<Vehicle, "currentMileage" | "reportedMileage">;
  /** What shows when there is no reading at all. */
  empty?: string;
  align?: "left" | "right";
};

/**
 * The vehicle's km (latest vistoria/manutenção) and, under it, a bigger km
 * the customer typed on a request still open: "informado, não conferido" —
 * it becomes the km when the request turns into a maintenance.
 */
export function VehicleMileage({ vehicle, empty = "—", align = "left" }: VehicleMileageProps) {
  const reported = reportedMileageText(vehicle.reportedMileage);
  return (
    <Box className={align === "right" ? "text-right" : undefined}>
      <Text className="tabular-nums">
        {vehicle.currentMileage !== null ? formatMileage(vehicle.currentMileage) : empty}
      </Text>
      {reported && (
        <Text
          size="xs"
          tone="muted"
          className="tabular-nums"
          title={reported.hint}
        >
          {reported.text}
        </Text>
      )}
    </Box>
  );
}
