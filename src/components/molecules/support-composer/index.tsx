import { SendHorizontal } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { Textarea } from "@/components/atoms/textarea";

type SupportComposerProps = {
  placeholder: string;
  pending: boolean;
  /** Resolves true when the text may be cleared (sent, or recorded as failed). */
  onSend: (text: string) => Promise<boolean>;
  /** Every change of the text ("digitando…" for the customer). */
  onTextChange?: (text: string) => void;
};

/** Reply box: Enter sends, Shift+Enter breaks the line. Grows with the text. */
export function SupportComposer({
  placeholder,
  pending,
  onSend,
  onTextChange,
}: SupportComposerProps) {
  const [text, setText] = useState("");
  const trimmed = text.trim();

  const send = async () => {
    if (!trimmed || pending) return;
    if (await onSend(trimmed)) setText("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void send();
  };

  return (
    <Box className="flex items-end gap-2">
      <Textarea
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onTextChange?.(event.target.value);
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label="Responder ao cliente"
        rows={1}
        className="max-h-40 min-h-11 resize-none [field-sizing:content] md:min-h-10"
      />
      <Button
        type="button"
        size="icon"
        onClick={() => void send()}
        disabled={!trimmed || pending}
        aria-label="Enviar resposta"
        className="shrink-0"
      >
        {pending ? <Spinner className="text-primary-foreground" /> : <SendHorizontal />}
      </Button>
    </Box>
  );
}
