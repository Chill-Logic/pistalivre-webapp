import { Info } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/atoms/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/atoms/tooltip";

/**
 * An (i) that explains on hover — and on tap, since a phone has no hover.
 * For the long text a screen doesn't need to show all the time.
 */
export function HelpTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen} delayDuration={150}>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          className="size-6 text-muted-foreground"
          onClick={() => setOpen((o) => !o)}
        >
          <Info className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm whitespace-pre-line leading-relaxed">{children}</TooltipContent>
    </Tooltip>
  );
}
