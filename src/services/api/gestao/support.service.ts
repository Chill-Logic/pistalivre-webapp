import { http } from "@/services/http/client";
import type {
  SupportMetrics,
  SupportMetricsPeriod,
  SupportTicketDetail,
  SupportTicketList,
  SupportTicketListParams,
} from "@/types/support";

/**
 * Atendimento: the WhatsApp conversations (bot "Livrinho Assistente" + team). Every
 * action answers the updated ticket, so the screen needs no extra round trip.
 */
export const supportService = {
  async list(
    params: SupportTicketListParams & { page: number; pageSize: number },
  ) {
    const { data } = await http.get<SupportTicketList>("/support/tickets", {
      params: {
        status: params.status,
        q: params.q || undefined,
        page: params.page,
        pageSize: params.pageSize,
      },
    });
    return data;
  },
  async get(id: string) {
    const { data } = await http.get<SupportTicketDetail>(
      `/support/tickets/${id}`,
    );
    return data;
  },
  async assume(id: string) {
    const { data } = await http.post<SupportTicketDetail>(
      `/support/tickets/${id}/assume`,
    );
    return data;
  },
  /** Back to the bot ("Devolver ao Livrinho"). */
  async giveBack(id: string) {
    const { data } = await http.post<SupportTicketDetail>(
      `/support/tickets/${id}/return`,
    );
    return data;
  },
  async close(id: string, note: string | null, farewell: boolean) {
    const { data } = await http.post<SupportTicketDetail>(
      `/support/tickets/${id}/close`,
      {
        ...(note ? { note } : {}),
        farewell,
      },
    );
    return data;
  },
  /**
   * Sends through WhatsApp. If the bridge fails the API answers 502
   * PROVIDER_ERROR, but the message stays recorded as FAILED.
   */
  async sendMessage(id: string, text: string) {
    const { data } = await http.post<SupportTicketDetail>(
      `/support/tickets/${id}/messages`,
      { text },
    );
    return data;
  },
  /** "digitando…" for the customer while someone writes (true) / stopped (false). */
  async typing(id: string, typing: boolean) {
    await http.post(`/support/tickets/${id}/typing`, { typing });
  },
  /** Blue ticks on the customer's unanswered messages (the conversation was opened). */
  async markRead(id: string) {
    const { data } = await http.post<{ read: number }>(
      `/support/tickets/${id}/read`,
    );
    return data;
  },
  async metrics(period: SupportMetricsPeriod) {
    const { data } = await http.get<SupportMetrics>("/support/metrics", {
      params: { period },
    });
    return data;
  },
};
