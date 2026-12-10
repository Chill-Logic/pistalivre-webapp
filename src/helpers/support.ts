import type { BadgeVariantProps } from "@/components/atoms/badge/variants";
import {
  SUPPORT_BOT_NAME,
  SUPPORT_GROUP_GAP_MS,
  SUPPORT_PHONE_STAFF_NAME,
} from "@/constants/support";
import { toApiError } from "@/helpers/api-error";
import type {
  SupportLastMessage,
  SupportMessage,
  SupportTicketDetail,
  SupportTicketListItem,
  SupportTicketStatus,
  SupportTimelineEntry,
} from "@/types/support";
import { formatDate } from "@/utils/format";
import { maskPhone } from "@/utils/masks";

/** Amber = someone should act; the rest stays neutral (red is for the main action). */
const STATUS_VARIANT: Record<SupportTicketStatus, BadgeVariantProps["variant"]> = {
  WAITING_TEAM: "warning",
  HUMAN: "neutral",
  BOT: "outline",
  CLOSED: "outline",
};

export function supportStatusVariant(status: SupportTicketStatus) {
  return STATUS_VARIANT[status];
}

/** The customer's name; without a registration, the WhatsApp name (or the phone). */
export function supportContactName(
  ticket: Pick<SupportTicketListItem, "customer" | "contactName" | "phone">,
) {
  return ticket.customer?.name ?? ticket.contactName ?? supportPhone(ticket.phone);
}

/** "(21) 98765-4321" from the WhatsApp number (DDI dropped). */
export function supportPhone(phone: string) {
  return maskPhone(phone) || phone;
}

/** Who wrote it, as the conversation shows it (null = the customer). */
export function supportAuthorLabel(
  message: Pick<SupportMessage, "author" | "authorName">,
) {
  if (message.author === "BOT") return SUPPORT_BOT_NAME;
  if (message.author === "STAFF") return message.authorName ?? SUPPORT_PHONE_STAFF_NAME;
  return null;
}

/**
 * "Livrinho Assistente: …", "Você: …" or "Maria: …" before the list's preview. The
 * API sends only the author's name, so "Você" compares names.
 */
export function supportPreviewPrefix(
  message: SupportLastMessage,
  currentUserName: string | undefined,
) {
  if (message.author === "STAFF" && message.authorName && message.authorName === currentUserName) {
    return "Você";
  }
  return supportAuthorLabel(message);
}

/**
 * This message continues the previous one's block (WhatsApp style): same
 * person, nothing in between (no event, no new day) and close in time. System
 * notes and the day separator break the block.
 */
export function continuesSupportBlock(
  entry: SupportTimelineEntry,
  previous: SupportTimelineEntry | undefined,
  sameDay: boolean,
) {
  if (!previous || !sameDay) return false;
  if (entry.kind !== "message" || previous.kind !== "message") return false;
  const [a, b] = [previous.message, entry.message];
  if (a.author === "SYSTEM" || b.author === "SYSTEM") return false;
  if (a.author !== b.author || a.authorName !== b.authorName) return false;
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() <= SUPPORT_GROUP_GAP_MS;
}

/** Messages and events in one line of time (an event first on a tie). */
export function supportTimeline(
  ticket: Pick<SupportTicketDetail, "messages" | "events">,
): SupportTimelineEntry[] {
  const entries: SupportTimelineEntry[] = [
    ...ticket.events.map((event) => ({ kind: "event" as const, at: event.createdAt, event })),
    ...ticket.messages.map((message) => ({
      kind: "message" as const,
      at: message.createdAt,
      message,
    })),
  ];
  return entries.sort((a, b) => {
    const diff = new Date(a.at).getTime() - new Date(b.at).getTime();
    if (diff !== 0) return diff;
    return a.kind === b.kind ? 0 : a.kind === "event" ? -1 : 1;
  });
}

/** The event's line: its label, plus who did it when the label doesn't say. */
export function supportEventText(event: { label: string; userName: string | null }) {
  if (!event.userName || event.label.includes(event.userName)) return event.label;
  return `${event.label} · ${event.userName}`;
}

/**
 * Someone else took the conversation: the detail answers 404 (it's theirs
 * now) and "Assumir" answers 409.
 */
export function isSupportTakenError(error: unknown) {
  const status = toApiError(error).status;
  return status === 404 || status === 409;
}

export function isSupportProviderError(error: unknown) {
  return toApiError(error).code === "PROVIDER_ERROR";
}

export function minutesSince(value: string, now: number) {
  return Math.max(0, (now - new Date(value).getTime()) / 60_000);
}

/** "Assumir" exists while the bot has it or it waits for the team. */
export function canAssumeSupport(status: SupportTicketStatus) {
  return status === "BOT" || status === "WAITING_TEAM";
}

export function isImageAttachment(attachment: { contentType: string }) {
  return attachment.contentType.startsWith("image/");
}

const DAY_MS = 24 * 60 * 60_000;

/** Day separator of the conversation: "Hoje", "Ontem" or the date (Brasília). */
export function supportDayLabel(value: string, now: number) {
  const day = formatDate(value);
  if (day === formatDate(new Date(now))) return "Hoje";
  if (day === formatDate(new Date(now - DAY_MS))) return "Ontem";
  return day;
}

/** "14:32" in Brasília. */
export function supportTime(value: string) {
  return new Date(value).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

/** The newest message the customer sent (marking the conversation read follows it). */
export function lastCustomerMessageId(
  messages: Pick<SupportMessage, "id" | "author">[],
): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].author === "CUSTOMER") return messages[i].id;
  }
  return null;
}
