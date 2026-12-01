import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card } from "@/components/atoms/card";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import { Text } from "@/components/atoms/text";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { AiGapResolveButton } from "@/components/organisms/ai-gap-resolve-button";
import { gapChannel, gapReason, gapResolvedText, gapWho } from "@/helpers/ai-audit";
import type { AiGapItem } from "@/types/ai";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/format";

type AiGapListProps = {
  entries: AiGapItem[] | undefined;
  isLoading: boolean;
  isRefreshing: boolean;
  onOpen: (id: string) => void;
};

/** The unanswered questions on the phone (cards). */
export function AiGapList({
  entries,
  isLoading,
  isRefreshing,
  onOpen,
}: AiGapListProps) {
  if (isLoading) {
    return (
      <SkeletonRegion label="Carregando perguntas…">
        <Box className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="space-y-2 p-4">
              <Skeleton shape="text" className="w-full" />
              <Skeleton shape="pill" className="h-5 w-24" />
              <Skeleton shape="text" className="w-1/2 text-xs" />
            </Card>
          ))}
        </Box>
      </SkeletonRegion>
    );
  }
  return (
    <List
      aria-busy={isRefreshing}
      className={cn(
        "space-y-3 transition-opacity",
        isRefreshing && "opacity-60",
      )}
    >
      {entries?.map((gap) => (
        <ListItem key={gap.id}>
          <Card className="w-full space-y-2 p-4">
            <Button
              type="button"
              variant="ghost"
              className="h-auto md:h-auto w-full justify-start p-0 text-left"
              onClick={() => onOpen(gap.id)}
            >
              <Text weight="medium" className="whitespace-normal break-words">
                {gap.question || "—"}
              </Text>
            </Button>
            <Box className="flex flex-wrap gap-2">
              <Badge variant="outline">{gapReason(gap)}</Badge>
              {gap.resolution && <Badge variant="success">Resolvida</Badge>}
            </Box>
            {gap.detail && (
              <Text size="xs" tone="muted" className="whitespace-normal break-words">
                {gap.detail}
              </Text>
            )}
            <Text size="xs" tone="muted" className="whitespace-normal">
              {formatDateTime(gap.createdAt)} · {gapChannel(gap)} · {gapWho(gap)}
            </Text>
            {gap.resolution && (
              <Text size="xs" tone="muted" className="whitespace-normal break-words">
                {gapResolvedText(gap.resolution)}
              </Text>
            )}
            <AiGapResolveButton gap={gap} />
          </Card>
        </ListItem>
      ))}
    </List>
  );
}
