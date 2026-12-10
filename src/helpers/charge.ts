import type { BadgeVariantProps } from "@/components/atoms/badge/variants";
import type { ChargeSituation } from "@/types/charge";

const SITUATION: Record<
  ChargeSituation,
  { label: string; variant: BadgeVariantProps["variant"] }
> = {
  paid: { label: "Pago", variant: "success" },
  partial: { label: "Pago parcial", variant: "warning" },
  overdue: { label: "Vencido", variant: "error" },
  open: { label: "A vencer", variant: "neutral" },
};

/** The badge of the server's `situation` (label + color). */
export function chargeSituationBadge(situation: ChargeSituation) {
  return SITUATION[situation];
}

/** Base64 PNG from the gateway → src for an image. */
export function pixImageSrc(encodedImage: string) {
  return `data:image/png;base64,${encodedImage}`;
}
