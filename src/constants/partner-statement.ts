import type { BadgeVariantProps } from "@/components/atoms/badge/variants";
import type { PartnerStatementTone } from "@/types/partner-statement";

/** Badge of a month's situation in the partner statement (tone from the server). */
export const STATEMENT_TONE_BADGE: Record<
  PartnerStatementTone,
  BadgeVariantProps["variant"]
> = {
  neutral: "neutral",
  success: "success",
  warning: "warning",
  danger: "error",
};
