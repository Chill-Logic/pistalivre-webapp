import {
  AI_AUDIT_CHANNEL_LABELS,
  AI_AUDIT_METHOD_LABELS,
  AI_GAP_REASON_LABELS,
} from "@/constants/integrations";
import type { AiAuditEntry, AiGapItem, AiGapResolution } from "@/types/ai";
import { formatDateTime } from "@/utils/format";

/** "Ferramenta: Buscar locações" / "Token renovado" / "Pergunta sem resposta". */
export function auditEvent(
  entry: AiAuditEntry,
  toolTitle: (name: string) => string,
) {
  const method = AI_AUDIT_METHOD_LABELS[entry.method] ?? entry.method;
  return entry.tool && entry.method !== "gap.report"
    ? `${method}: ${toolTitle(entry.tool)}`
    : method;
}

/** What a gap report says (its input): the question, why, and what was missing. */
export function auditGap(entry: AiAuditEntry) {
  const input =
    typeof entry.input === "object" && entry.input !== null
      ? (entry.input as Record<string, unknown>)
      : {};
  const text = (key: string) =>
    typeof input[key] === "string" ? (input[key] as string) : "";
  const reason = text("motivo") || "sem_motivo";
  return {
    question: text("pergunta"),
    reason: AI_GAP_REASON_LABELS[reason] ?? reason,
    detail: text("detalhe"),
  };
}

export function auditChannel(entry: AiAuditEntry) {
  return AI_AUDIT_CHANNEL_LABELS[entry.channel] ?? entry.channel;
}

/** Who and through what: "Ana · Claude" / "Ana · chat do sistema". */
export function auditWho(entry: AiAuditEntry) {
  const app =
    entry.clientName ?? (entry.channel === "chat" ? "chat do sistema" : null);
  return (
    [entry.userName ?? (entry.userId ? "Usuário removido" : null), app]
      .filter(Boolean)
      .join(" · ") || "—"
  );
}

/** A Lacunas row (GET /ai/audit/gaps item): the reason in Portuguese. */
export function gapReason(gap: AiGapItem) {
  return AI_GAP_REASON_LABELS[gap.reason] ?? gap.reason;
}

export function gapChannel(gap: AiGapItem) {
  return AI_AUDIT_CHANNEL_LABELS[gap.channel] ?? gap.channel;
}

/** "Ana · Claude" / "Ana · chat do sistema". */
export function gapWho(gap: AiGapItem) {
  const app = gap.clientName ?? (gap.channel === "chat" ? "chat do sistema" : null);
  return [gap.userName, app].filter(Boolean).join(" · ") || "—";
}

/** "Resolvida em 30/11/2026 14:02 por Jhonathan — feito na 1.64.0". */
export function gapResolvedText(resolution: AiGapResolution) {
  return `Resolvida em ${formatDateTime(resolution.resolvedAt)}${resolution.resolvedByName ? ` por ${resolution.resolvedByName}` : ""}${resolution.note ? ` — ${resolution.note}` : ""}`;
}
