import { Box } from "@/components/atoms/box";
import { Text } from "@/components/atoms/text";
import { useSupportWaitingCount } from "@/hooks/api/gestao/support/useSupport";

/**
 * Sidebar counter of "Atendimento": conversations waiting for the team.
 * Nothing when zero; a dot on the icon-only sidebar.
 */
export function SupportWaitingBadge({ collapsed = false }: { collapsed?: boolean }) {
  const waiting = useSupportWaitingCount();
  const count = waiting.data ?? 0;
  if (count === 0) return null;
  const label = `${count} aguardando a equipe`;

  if (collapsed) {
    return (
      <Box
        role="status"
        aria-label={label}
        className="absolute right-2 top-2 size-2 rounded-full bg-warning-foreground"
      />
    );
  }

  return (
    <Text
      inline
      size="xs"
      weight="semibold"
      role="status"
      aria-label={label}
      className="ml-auto min-w-5 shrink-0 rounded bg-warning px-1.5 py-0.5 text-center tabular-nums text-warning-foreground"
    >
      {count > 99 ? "99+" : count}
    </Text>
  );
}
