import { ChevronLeft, ChevronRight } from "lucide-react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Text } from "@/components/atoms/text";
import type { PartnerStatementView } from "@/types/partner-statement";

/** Previous / next month of the statement (handy on the phone). */
export function PartnerStatementMonthNav({
  view,
  onSelect,
}: {
  view: PartnerStatementView;
  onSelect: (key: string) => void;
}) {
  return (
    <Box className="flex items-center justify-between gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={!view.previous}
        onClick={() => view.previous && onSelect(view.previous.key)}
        aria-label={view.previous ? `Ver ${view.previous.label}` : "Mês anterior"}
      >
        <ChevronLeft />
      </Button>
      <Text weight="semibold" className="first-letter:uppercase">
        {view.document.month.label}
      </Text>
      <Button
        variant="outline"
        size="sm"
        disabled={!view.next}
        onClick={() => view.next && onSelect(view.next.key)}
        aria-label={view.next ? `Ver ${view.next.label}` : "Próximo mês"}
      >
        <ChevronRight />
      </Button>
    </Box>
  );
}
