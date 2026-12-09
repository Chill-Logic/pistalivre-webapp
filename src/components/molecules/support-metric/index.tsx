import type { ReactNode } from "react";
import { Box } from "@/components/atoms/box";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { cn } from "@/utils/cn";

type SupportMetricProps = {
  label: string;
  value: ReactNode;
  /** Short note under the number ("mais antiga: 32 min"). */
  hint?: ReactNode;
  /** Something to look at now (people waiting too long). */
  alert?: boolean;
};

/** One number of the indicators strip: compact, no card of its own. */
export function SupportMetric({ label, value, hint, alert = false }: SupportMetricProps) {
  return (
    <Box className="min-w-0 space-y-0.5">
      <Text size="xs" tone="muted" weight="medium" truncate>
        {label}
      </Text>
      <Text
        size="lg"
        weight="bold"
        className={cn("tabular-nums leading-tight", alert && "text-warning-foreground")}
      >
        {value}
      </Text>
      {hint && (
        <Text size="xs" tone="muted" truncate>
          {hint}
        </Text>
      )}
    </Box>
  );
}

export function SupportMetricSkeleton() {
  return (
    <Box className="space-y-1.5">
      <Skeleton shape="text" className="w-24 text-xs" />
      <Skeleton shape="text" className="w-14 text-lg" />
    </Box>
  );
}
