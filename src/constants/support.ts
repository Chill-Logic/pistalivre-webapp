import type { SupportCounts, SupportMetricsPeriod, SupportStatusFilter } from "@/types/support";

/** Conversations per page of the list (the API caps it too). */
export const SUPPORT_PAGE_SIZE = 30;

/**
 * Messages of the same person this close together read as one block, like
 * WhatsApp: the name and the bubble's tail only on the first.
 */
export const SUPPORT_GROUP_GAP_MS = 10 * 60_000;

/**
 * How often the reply box tells the customer "digitando…" while the text
 * changes. The bridge keeps it ~8 s after each ping, so a steady typist
 * never blinks and a pause fades it.
 */
export const SUPPORT_TYPING_PING_MS = 5_000;

/** Waiting longer than this for the team = highlighted in the list. */
export const SUPPORT_WAIT_ALERT_MINUTES = 15;

/** Who replied: the bot's name in the conversations. */
export const SUPPORT_BOT_NAME = "Livrinho Assistente";

/** A STAFF message without a user behind it came from the company phone. */
export const SUPPORT_PHONE_STAFF_NAME = "Equipe (celular)";

/** Same id for every "taken by someone else" notice: never two toasts at once. */
export const SUPPORT_TAKEN_TOAST_ID = "support-taken";
export const SUPPORT_TAKEN_MESSAGE = "Este atendimento foi assumido por outra pessoa.";

/**
 * The list's tabs. A conversation someone assumed is visible only to that
 * person (owner's rule: no micromanagement), so "human" is "Meus
 * atendimentos": the ones I took, plus the ones taken by the company phone.
 */
export const SUPPORT_TABS: {
  value: Exclude<SupportStatusFilter, "open">;
  label: string;
  count: (counts: SupportCounts) => number;
}[] = [
  { value: "waiting", label: "Aguardando a equipe", count: (c) => c.waiting },
  { value: "human", label: "Meus atendimentos", count: (c) => c.human },
  { value: "bot", label: "Livrinho", count: (c) => c.bot },
  { value: "closed", label: "Encerrados", count: (c) => c.closed },
  { value: "all", label: "Todos", count: (c) => c.open + c.closed },
];

export const SUPPORT_PERIODS: { value: SupportMetricsPeriod; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
];

/** URL params of the screen (Portuguese, like the other lists). */
export const SUPPORT_PARAMS = {
  ticket: "id",
  status: "situacao",
  query: "q",
  period: "periodo",
} as const;
