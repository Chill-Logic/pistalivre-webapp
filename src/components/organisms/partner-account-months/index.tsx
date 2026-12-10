import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { STATEMENT_TONE_BADGE } from "@/constants/partner-statement";
import type { PartnerAccountMonth } from "@/types/partner-statement";
import { cn } from "@/utils/cn";
import { formatCalendarDate, formatCurrency } from "@/utils/format";

function detailOf(month: PartnerAccountMonth) {
  if (month.status === "RUNNING") {
    const paid = `Até hoje ${formatCurrency(month.runningPayout ?? 0)}`;
    return month.runningForecast
      ? `${paid} · previsto ${formatCurrency(month.runningForecast)}`
      : paid;
  }
  if (month.status === "PAID") return `Pago ${formatCurrency(month.paid)}`;
  if (month.status === "NO_PAYOUT") return "Nada a repassar";
  const due = month.dueDate
    ? `${month.overdue ? "venceu" : "vence"} ${formatCalendarDate(month.dueDate)}`
    : "";
  return `Falta ${formatCurrency(month.missing)}${due ? ` · ${due}` : ""}`;
}

/**
 * Every month of the contract (newest first) with its situation: "Repasse em
 * aberto", "Pago em parte", "Pago", "Sem repasse" or the running month.
 * Clicking opens the month's statement.
 */
export function PartnerAccountMonths({
  months,
  selected,
  onSelect,
}: {
  months: PartnerAccountMonth[];
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Meses</CardTitle>
      </CardHeader>
      <CardContent className="px-0 pb-2">
        <List className="divide-y">
          {months.map((month) => (
            <ListItem key={month.key}>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onSelect(month.key)}
                aria-current={selected === month.key ? "true" : undefined}
                className={cn(
                  "h-auto w-full items-start md:h-auto justify-between gap-3 whitespace-normal rounded-none px-6 py-3 text-left font-normal",
                  selected === month.key && "bg-foreground/[0.06]",
                )}
              >
                <Box className="min-w-0 flex-1 space-y-0.5">
                  <Text weight="medium" className="first-letter:uppercase">
                    {month.label}
                  </Text>
                  <Text size="xs" tone={month.overdue ? "destructive" : "muted"}>
                    {detailOf(month)}
                  </Text>
                </Box>
                <Box className="flex shrink-0 flex-col items-end gap-1">
                  <Badge variant={STATEMENT_TONE_BADGE[month.tone]}>
                    {month.statusLabel}
                  </Badge>
                  {month.status !== "RUNNING" && month.status !== "NO_PAYOUT" && (
                    <Text size="xs" className="tabular-nums">
                      {formatCurrency(month.payout)}
                    </Text>
                  )}
                </Box>
              </Button>
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  );
}

export function PartnerAccountMonthsSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-16" />
      </CardHeader>
      <CardContent className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Box key={i} className="flex justify-between gap-3">
            <Box className="space-y-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-36" />
            </Box>
            <Skeleton className="h-5 w-20" />
          </Box>
        ))}
      </CardContent>
    </Card>
  );
}
