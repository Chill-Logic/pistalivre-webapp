/** Atendimento: WhatsApp conversations of customers with the bot ("Livrinho Assistente") and the team. */

export type SupportTicketStatus = "BOT" | "WAITING_TEAM" | "HUMAN" | "CLOSED";

/** The list's filter (`open` = everything not CLOSED, the API default). */
export type SupportStatusFilter =
  | "waiting"
  | "human"
  | "bot"
  | "closed"
  | "open"
  | "all";

export type SupportMessageAuthor = "CUSTOMER" | "BOT" | "STAFF" | "SYSTEM";

export type SupportPerson = { id: string; name: string };

export type SupportTopic = { topic: string; label: string };

export type SupportLastMessage = {
  author: SupportMessageAuthor;
  /** STAFF with null = sent from the company phone (no user behind it). */
  authorName: string | null;
  text: string;
  createdAt: string;
};

export type SupportTicketListItem = {
  id: string;
  protocol: string;
  status: SupportTicketStatus;
  statusLabel: string;
  phone: string;
  /** The WhatsApp profile name (no registration needed). */
  contactName: string | null;
  customer: SupportPerson | null;
  /** Not a customer but a partner (payout notices). Absent on older APIs. */
  partner?: SupportPerson | null;
  assignedUser: SupportPerson | null;
  openedAt: string;
  lastMessageAt: string;
  escalatedAt: string | null;
  escalationReason: string | null;
  lastMessage: SupportLastMessage | null;
  topics: SupportTopic[];
};

export type SupportCounts = {
  waiting: number;
  human: number;
  bot: number;
  closed: number;
  open: number;
};

export type SupportTicketList = {
  items: SupportTicketListItem[];
  total: number;
  counts: SupportCounts;
};

export type SupportTicketListParams = {
  status: SupportStatusFilter;
  q: string;
};

export type SupportAttachment = {
  id: string;
  fileName: string;
  contentType: string;
  /** Authenticated file path, like `DocumentDto.url`. */
  url: string;
};

export type SupportMessage = {
  id: string;
  author: SupportMessageAuthor;
  authorName: string | null;
  text: string;
  createdAt: string;
  delivery: "SENT" | "FAILED" | null;
  error: string | null;
  attachments: SupportAttachment[];
};

export type SupportEvent = {
  id: string;
  type: string;
  label: string;
  userName: string | null;
  createdAt: string;
  data: Record<string, unknown> | null;
};

export type SupportRental = {
  id: string;
  code: string;
  status: string;
  statusLabel: string;
  vehicleLabel: string;
  plate: string;
};

export type SupportPreviousTicket = {
  id: string;
  protocol: string;
  status: SupportTicketStatus;
  statusLabel: string;
  openedAt: string;
  closedAt: string | null;
};

export type SupportCloseReason = "RESOLVED" | "BOT_DONE" | "BOT_IDLE" | "TIMEOUT";

export type SupportTicketDetail = SupportTicketListItem & {
  /** Someone else's (an admin looking): read only — no reply box, no actions. */
  readOnly: boolean;
  firstBotReplyAt: string | null;
  assignedAt: string | null;
  firstStaffReplyAt: string | null;
  closedAt: string | null;
  closeReason: SupportCloseReason | null;
  closeReasonLabel: string | null;
  closeNote: string | null;
  closedBy: SupportPerson | null;
  rentals: SupportRental[];
  messages: SupportMessage[];
  events: SupportEvent[];
  previous: SupportPreviousTicket[];
};

export type SupportMetricsPeriod = "today" | "7d" | "30d";

export type SupportMetrics = {
  total: number;
  open: number;
  waitingTeam: number;
  withTeam: number;
  resolvedByBot: number;
  /** Percent (0–100); null = nothing closed in the period. */
  botResolutionRate: number | null;
  escalated: number;
  withoutRegistration: number;
  medianMinutes: {
    waitForTeam: number | null;
    firstStaffReply: number | null;
    resolution: number | null;
    firstBotReply: number | null;
  };
  oldestWaitingMinutes: number | null;
  topics: (SupportTopic & { count: number })[];
};

/** One line of the conversation: a message or a timeline event, in time order. */
export type SupportTimelineEntry =
  | { kind: "message"; at: string; message: SupportMessage }
  | { kind: "event"; at: string; event: SupportEvent };
