import { AlertTriangle, FileText } from "lucide-react";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Skeleton } from "@/components/atoms/skeleton";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";
import { AudioPlayer } from "@/components/molecules/audio-player";
import { SecureImage } from "@/components/molecules/secure-image";
import { isAudioFile } from "@/helpers/files";
import { isImageAttachment, supportAuthorLabel, supportTime } from "@/helpers/support";
import type { SupportAttachment, SupportMessage } from "@/types/support";
import { cn } from "@/utils/cn";

type SupportMessageBubbleProps = {
  message: SupportMessage;
  onOpenImage: (attachment: SupportAttachment) => void;
  onViewFile: (attachment: SupportAttachment) => void;
  /** The file being opened (spinner on its button). */
  viewingId?: string | null;
  /**
   * Continues the previous message's block (same person, close in time):
   * no name, no tail, closer to the one above — like WhatsApp.
   */
  continued?: boolean;
};

/**
 * One message: the customer on the left; the bot and the team on the right,
 * with who wrote it; system notes centered and quiet. A message WhatsApp
 * did not deliver says so, with the error.
 */
export function SupportMessageBubble({
  message,
  onOpenImage,
  onViewFile,
  viewingId,
  continued = false,
}: SupportMessageBubbleProps) {
  if (message.author === "SYSTEM") {
    return (
      <Box className="flex justify-center px-6">
        <Text size="xs" tone="muted" className="whitespace-pre-line text-center">
          {message.text} · {supportTime(message.createdAt)}
        </Text>
      </Box>
    );
  }

  const fromCustomer = message.author === "CUSTOMER";
  const author = supportAuthorLabel(message);
  const failed = message.delivery === "FAILED";
  const images = message.attachments.filter(isImageAttachment);
  const files = message.attachments.filter((file) => !isImageAttachment(file));

  return (
    <Box
      className={cn(
        "flex flex-col gap-1",
        fromCustomer ? "items-start" : "items-end",
        // The list spaces items 0.75rem apart (space-y-3); a continuation sits 0.25rem below.
        continued && "!mt-1",
      )}
    >
      {author && !continued && (
        <Text size="xs" tone="muted" weight="medium" className="px-1">
          {author}
        </Text>
      )}
      <Box
        className={cn(
          "max-w-[85%] space-y-2 rounded-2xl px-3 py-2 lg:max-w-[75%]",
          // The squared corner is the "tail": only the first of a block has it.
          fromCustomer
            ? cn("border bg-card", !continued && "rounded-tl-none")
            : cn(
                message.author === "BOT" ? "bg-foreground/[0.06]" : "bg-foreground/[0.11]",
                !continued && "rounded-tr-none",
              ),
          failed && "ring-1 ring-destructive/60",
        )}
      >
        {images.length > 0 && (
          <Box className="flex flex-wrap gap-1.5">
            {images.map((image) => (
              <Button
                key={image.id}
                type="button"
                variant="ghost"
                onClick={() => onOpenImage(image)}
                aria-label={`Ampliar ${image.fileName}`}
                className="size-28 overflow-hidden rounded-lg p-0 md:size-32"
              >
                <SecureImage file={image} alt={image.fileName} />
              </Button>
            ))}
          </Box>
        )}
        {files.map((file) =>
          isAudioFile(file) ? (
            <AudioPlayer key={file.id} file={file} className="w-60 max-w-full" />
          ) : (
            <Button
              key={file.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onViewFile(file)}
              disabled={viewingId === file.id}
              className="max-w-full justify-start bg-card"
            >
              {viewingId === file.id ? <Spinner /> : <FileText />}
              <Text inline size={null} truncate>
                {file.fileName}
              </Text>
            </Button>
          ),
        )}
        {message.text && (
          <Text className="whitespace-pre-line break-words">{message.text}</Text>
        )}
        <Text size="xs" tone="muted" className="text-right tabular-nums">
          {supportTime(message.createdAt)}
        </Text>
      </Box>
      {failed && (
        <Text
          size="xs"
          tone="destructive"
          className="flex max-w-[85%] items-start gap-1 px-1 lg:max-w-[75%]"
        >
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {message.error
            ? `Não entregue pelo WhatsApp (${message.error.replace(/\.$/, "")}). O cliente não recebeu esta mensagem.`
            : "Não entregue pelo WhatsApp. O cliente não recebeu esta mensagem."}
        </Text>
      )}
    </Box>
  );
}

export function SupportMessageBubbleSkeleton({ right = false }: { right?: boolean }) {
  return (
    <Box className={cn("flex", right ? "justify-end" : "justify-start")}>
      <Skeleton className={cn("h-14 rounded-2xl", right ? "w-1/2" : "w-2/5")} />
    </Box>
  );
}
