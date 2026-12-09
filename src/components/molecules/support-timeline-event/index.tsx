import { Box } from "@/components/atoms/box";
import { Text } from "@/components/atoms/text";

type SupportTimelineEventProps = {
  text: string;
  /** Time of the event (already formatted), or a day ("Hoje"). */
  meta?: string;
  /** A day separator reads a bit stronger than an event. */
  variant?: "event" | "day";
};

/** A thin line of the timeline between messages (opened, assumed, closed…). */
export function SupportTimelineEvent({ text, meta, variant = "event" }: SupportTimelineEventProps) {
  return (
    <Box className="flex items-center gap-3 py-1" role="separator" aria-label={text}>
      <Box className="h-px flex-1 bg-border" />
      <Text
        size="xs"
        tone="muted"
        weight={variant === "day" ? "semibold" : "normal"}
        className="max-w-[80%] text-center"
      >
        {text}
        {meta && (
          <Text inline size={null} className="tabular-nums">
            {" "}
            · {meta}
          </Text>
        )}
      </Text>
      <Box className="h-px flex-1 bg-border" />
    </Box>
  );
}
