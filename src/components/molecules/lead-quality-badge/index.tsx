import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Text } from "@/components/atoms/text";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/atoms/tooltip";
import { leadQualityLabel } from "@/helpers/crm";
import type { LeadQuality } from "@/types/crm";

/**
 * "Suspeito" (red) / "Atenção" (amber) with the reasons on hover. Nothing for
 * a normal lead: the badge only shows up when there's something to look at.
 */
export function LeadQualityBadge({ quality }: { quality: LeadQuality | null }) {
  if (!quality || quality.level === "OK") return null;
  const reasons = quality.flags.filter((flag) => flag.weight > 0);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant={quality.level === "SUSPECT" ? "error" : "warning"}
          tabIndex={0}
          aria-label={`${leadQualityLabel(quality.level)}: ${reasons.map((r) => r.label).join("; ")}`}
          className="shrink-0 cursor-help"
        >
          {leadQualityLabel(quality.level)}
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-72">
        <Box className="space-y-1">
          <Text size="xs" weight="semibold">
            Nota {quality.score} de 100
          </Text>
          {reasons.map((flag) => (
            <Text key={flag.code} size="xs">
              • {flag.label}
              {flag.detail ? ` (${flag.detail})` : ""}
            </Text>
          ))}
        </Box>
      </TooltipContent>
    </Tooltip>
  );
}
