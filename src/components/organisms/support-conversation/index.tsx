import { ArrowLeft, Hand, PanelRight, Undo2 } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { Alert } from "@/components/atoms/alert";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Card } from "@/components/atoms/card";
import { Heading } from "@/components/atoms/heading";
import { Skeleton } from "@/components/atoms/skeleton";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { SupportComposer } from "@/components/molecules/support-composer";
import {
  SupportMessageBubble,
  SupportMessageBubbleSkeleton,
} from "@/components/molecules/support-message-bubble";
import { SupportStatusBadge } from "@/components/molecules/support-status-badge";
import { SupportTimelineEvent } from "@/components/molecules/support-timeline-event";
import { PhotoLightbox } from "@/components/organisms/photo-lightbox";
import { SupportCloseDialog } from "@/components/organisms/support-close-dialog";
import { SUPPORT_PHONE_STAFF_NAME } from "@/constants/support";
import {
  canAssumeSupport,
  continuesSupportBlock,
  isImageAttachment,
  isSupportProviderError,
  lastCustomerMessageId,
  supportContactName,
  supportDayLabel,
  supportEventText,
  supportPhone,
  supportTime,
  supportTimeline,
} from "@/helpers/support";
import { useFileActions } from "@/hooks/api/comum/files/useFileActions";
import {
  useAssumeSupportTicket,
  useGiveBackSupportTicket,
  useMarkSupportRead,
  useSendSupportMessage,
  useSupportTyping,
} from "@/hooks/api/gestao/support/useSupport";
import { useNow } from "@/hooks/ui/useNow";
import { useStickToBottom } from "@/hooks/ui/useStickToBottom";
import type { GalleryPhoto } from "@/types/document";
import type { SupportAttachment, SupportTicketDetail } from "@/types/support";
import { cn } from "@/utils/cn";

type SupportConversationProps = {
  ticket: SupportTicketDetail;
  /** Phone: back to the list. */
  onBack?: () => void;
  /** When the side panel is hidden (narrow screens): opens it as a drawer. */
  onOpenAside?: () => void;
  className?: string;
};

/**
 * The open conversation: who, situation and the actions (assume, give back
 * to the bot, close), the messages with the timeline's events in between,
 * and the reply box. Answering a conversation not with the team takes it.
 */
export function SupportConversation({
  ticket,
  onBack,
  onOpenAside,
  className,
}: SupportConversationProps) {
  const now = useNow(60_000);
  const assume = useAssumeSupportTicket(ticket.id);
  const giveBack = useGiveBackSupportTicket(ticket.id);
  const send = useSendSupportMessage(ticket.id);
  const { view, download } = useFileActions();
  const timeline = useMemo(() => supportTimeline(ticket), [ticket]);
  const scrollRef = useStickToBottom<HTMLDivElement>(
    timeline.length,
    ticket.id,
  );

  // Every photo of the conversation in one viewer, in order.
  const gallery = useMemo<GalleryPhoto[]>(
    () =>
      ticket.messages.flatMap((message) =>
        message.attachments.filter(isImageAttachment).map((file) => ({
          key: file.id,
          label: file.fileName,
          file,
        })),
      ),
    [ticket.messages],
  );
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoOpen, setPhotoOpen] = useState(false);
  const openImage = (attachment: SupportAttachment) => {
    setPhotoIndex(
      Math.max(
        0,
        gallery.findIndex((photo) => photo.key === attachment.id),
      ),
    );
    setPhotoOpen(true);
  };

  const name = supportContactName(ticket);
  const closed = ticket.status === "CLOSED";
  // An admin reading someone else's conversation: no actions, no reply box,
  // no "digitando…" and no blue ticks for the customer.
  const readOnly = ticket.readOnly;
  // What the customer sees on WhatsApp: "digitando…" while someone writes
  // here, and the blue ticks once the conversation is open on screen.
  const typing = useSupportTyping(ticket.id, !closed && !readOnly);
  useMarkSupportRead(
    ticket.id,
    lastCustomerMessageId(ticket.messages),
    !closed && !readOnly,
  );
  const withTeam = ticket.status === "HUMAN";
  const busy = assume.isPending || giveBack.isPending;
  const owner = withTeam
    ? ticket.assignedUser
      ? `Com ${ticket.assignedUser.name}`
      : `Com a ${SUPPORT_PHONE_STAFF_NAME.toLowerCase()}`
    : null;

  const onSend = async (text: string) => {
    // Before it goes: otherwise "digitando…" could come back after the reply.
    typing.stop();
    try {
      await send.mutateAsync(text);
      return true;
    } catch (error) {
      // The bridge failed but the message was recorded (shown with the error).
      return isSupportProviderError(error);
    }
  };

  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <Box className="flex flex-wrap items-start gap-x-3 gap-y-2 border-b p-3 md:px-4">
        {onBack && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Voltar para as conversas"
            className="-ml-1 shrink-0"
          >
            <ArrowLeft className="!size-5" />
          </Button>
        )}
        <Box className="min-w-0 flex-1">
          <Box className="flex flex-wrap items-center gap-2">
            <Heading
              level={2}
              variant="section"
              className="min-w-0 truncate leading-tight"
            >
              {name}
            </Heading>
            <SupportStatusBadge
              status={ticket.status}
              label={ticket.statusLabel}
            />
          </Box>
          <Text size="xs" tone="muted" className="mt-1 tabular-nums">
            {[
              !ticket.customer && (ticket.partner ? "Parceiro" : "Sem cadastro"),
              supportPhone(ticket.phone),
              `Protocolo ${ticket.protocol}`,
              owner,
            ]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </Box>
        <Box className="flex flex-wrap items-center gap-2">
          {!readOnly && canAssumeSupport(ticket.status) && (
            <Button size="sm" onClick={() => assume.mutate()} disabled={busy}>
              {assume.isPending ? (
                <Spinner className="text-primary-foreground" />
              ) : (
                <Hand />
              )}
              Assumir
            </Button>
          )}
          {withTeam && !readOnly && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => giveBack.mutate()}
              disabled={busy}
            >
              {giveBack.isPending ? <Spinner /> : <Undo2 />}
              Devolver ao Livrinho
            </Button>
          )}
          {/* Also while the Livrinho has it (or it waits): close what's solved without assuming. */}
          {!closed && !readOnly && (
            <SupportCloseDialog
              ticketId={ticket.id}
              contactName={name}
              protocol={ticket.protocol}
              variant={withTeam ? "default" : "outline"}
            />
          )}
          {onOpenAside && (
            <Button size="sm" variant="outline" onClick={onOpenAside}>
              <PanelRight />
              Ficha
            </Button>
          )}
        </Box>
      </Box>

      <Box
        ref={scrollRef}
        className="scrollbar-quiet min-h-0 flex-1 space-y-3 overflow-y-auto bg-foreground/[0.015] p-3 md:p-4"
      >
        {timeline.length === 0 && (
          <Text size="xs" tone="muted" className="py-8 text-center">
            Nenhuma mensagem nesta conversa.
          </Text>
        )}
        {timeline.map((entry, index) => {
          const day = supportDayLabel(entry.at, now);
          const previous = timeline[index - 1];
          const newDay = !previous || supportDayLabel(previous.at, now) !== day;
          return (
            <Fragment
              key={`${entry.kind}-${entry.kind === "event" ? entry.event.id : entry.message.id}`}
            >
              {newDay && <SupportTimelineEvent text={day} variant="day" />}
              {entry.kind === "event" ? (
                <SupportTimelineEvent
                  text={supportEventText(entry.event)}
                  meta={supportTime(entry.at)}
                />
              ) : (
                <SupportMessageBubble
                  message={entry.message}
                  continued={continuesSupportBlock(entry, previous, !newDay)}
                  onOpenImage={openImage}
                  onViewFile={(file) => view.mutate(file)}
                  viewingId={view.isPending ? view.variables?.id : null}
                />
              )}
            </Fragment>
          );
        })}
      </Box>

      <Box className="border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-4 md:pb-3">
        {closed ? (
          <Alert variant="info" role="status">
            Atendimento encerrado — a próxima mensagem do cliente abre um novo
            protocolo.
          </Alert>
        ) : readOnly ? (
          <Alert variant="info" role="status">
            {ticket.assignedUser
              ? `Este atendimento está com ${ticket.assignedUser.name}.`
              : "Este atendimento está com outra pessoa da equipe."}{" "}
            Você vê como administrador; só quem assumiu responde.
          </Alert>
        ) : (
          <SupportComposer
            key={ticket.id}
            pending={send.isPending}
            onSend={onSend}
            onTextChange={typing.onText}
            placeholder={
              withTeam
                ? "Escreva a resposta, ela sai com o seu nome (Enter envia, Shift+Enter quebra a linha)"
                : "Responder assume o atendimento e sai com o seu nome (Enter envia)"
            }
          />
        )}
      </Box>

      <PhotoLightbox
        photos={gallery}
        index={photoIndex}
        onIndexChange={setPhotoIndex}
        open={photoOpen}
        onOpenChange={setPhotoOpen}
        onDownload={(photo) => photo.file && download.mutate(photo.file)}
        isDownloading={download.isPending}
      />
    </Card>
  );
}

/** The conversation's frame while it loads (header, bubbles, reply box). */
export function SupportConversationSkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <SkeletonRegion
        label="Carregando conversa…"
        className="flex min-h-0 flex-1 flex-col"
      >
        <Box className="space-y-2 border-b p-3 md:px-4">
          <Skeleton shape="text" className="w-48 text-base" />
          <Skeleton shape="text" className="w-64 text-xs" />
        </Box>
        <Box className="flex-1 space-y-4 p-4">
          <SupportMessageBubbleSkeleton />
          <SupportMessageBubbleSkeleton right />
          <SupportMessageBubbleSkeleton />
          <SupportMessageBubbleSkeleton right />
        </Box>
        <Box className="border-t p-3 md:px-4">
          <Skeleton className="h-11 w-full md:h-10" />
        </Box>
      </SkeletonRegion>
    </Card>
  );
}
