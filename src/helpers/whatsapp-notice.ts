import { toast } from "sonner";
import { errorMessage } from "@/helpers/api-error";
import type {
  WhatsAppNoticeOutcome,
  WhatsAppNoticeResult,
} from "@/types/whatsapp-notice";

/**
 * Sends the WhatsApp notice after a payment was saved (and its receipts went
 * up). A failure never undoes the payment: it comes back as "failed", with
 * the reason, so the screen can say it and offer "Avisar no WhatsApp" again.
 */
export async function sendWhatsAppNotice(
  enabled: boolean,
  send: () => Promise<WhatsAppNoticeResult>,
): Promise<WhatsAppNoticeOutcome> {
  if (!enabled) return { status: "skipped" };
  try {
    return { status: "sent", result: await send() };
  } catch (error) {
    return { status: "failed", message: errorMessage(error) };
  }
}

/** The second toast, when the notice was asked for: sent or why it didn't go. */
export function toastWhatsAppNotice(outcome: WhatsAppNoticeOutcome) {
  if (outcome.status === "sent") toast.success("Avisado no WhatsApp");
  else if (outcome.status === "failed") {
    toast.error(`Não avisou no WhatsApp: ${outcome.message}`);
  }
}
