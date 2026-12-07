import type { BadgeVariantProps } from "@/components/atoms/badge/variants";
import type { BarItem } from "@/types/chart";
import type {
  LeadFunnel,
  LeadListItem,
  LeadQualityLevel,
  LeadSignalEvent,
  LeadStatus,
  Touch,
} from "@/types/crm";

type Variant = BadgeVariantProps["variant"];

const STATUS_VARIANT: Record<LeadStatus, Variant> = {
  NEW: "neutral",
  CONTACTED: "neutral",
  QUALIFYING: "warning",
  DOCUMENTS: "warning",
  CONTRACT: "warning",
  WON: "success",
  LOST: "outline",
};

export function leadStatusVariant(status: LeadStatus): Variant {
  return STATUS_VARIANT[status] ?? "neutral";
}

/** Funnel stages in order (the label catalog keeps the domain order). */
export const LEAD_STAGES: LeadStatus[] = [
  "NEW",
  "CONTACTED",
  "QUALIFYING",
  "DOCUMENTS",
  "CONTRACT",
  "WON",
  "LOST",
];

/** "3 de 10 efetivados" per source, biggest first. */
export function sourceItems(funnel: LeadFunnel): BarItem[] {
  return [...funnel.bySource]
    .sort((a, b) => b.total - a.total)
    .map((source) => ({
      key: source.source,
      label: sourceLabel(source.source),
      value: source.total,
      display: `${source.won} de ${source.total} efetivados`,
    }));
}

export function lostReasonItems(funnel: LeadFunnel): BarItem[] {
  return funnel.lostReasons.map((reason) => ({
    key: reason.code,
    label: reason.label,
    value: reason.count,
    display: String(reason.count),
  }));
}

/** "google / cpc · campanha-x" — what brought the lead in. */
export function touchLabel(touch: Touch) {
  const channel = [touch.utmSource, touch.utmMedium]
    .filter(Boolean)
    .join(" / ");
  const parts = [channel || null, touch.utmCampaign].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "Direto";
}

/** The API says "direto" when there is no utm; show it as a label. */
export function sourceLabel(source: string) {
  return source === "direto" ? "Direto" : source;
}

/** A touch with anything recorded (otherwise it was a direct visit). */
export function hasTouchData(touch: Touch) {
  return Boolean(
    touch.utmSource || touch.utmCampaign || touch.referrer || touch.landing,
  );
}

/** "google / cpc" (source / medium) of one touch. */
export function touchChannel(touch: Touch) {
  return [touch.utmSource, touch.utmMedium].filter(Boolean).join(" / ") || "—";
}

/** List origin, as the management table: "instagram · black-friday". */
export function leadOriginLabel(lead: LeadListItem) {
  return [sourceLabel(lead.source), lead.campaign].filter(Boolean).join(" · ");
}

const QUALITY_LABEL: Record<LeadQualityLevel, string> = {
  OK: "Normal",
  ATTENTION: "Atenção",
  SUSPECT: "Suspeito",
};

export function leadQualityLabel(level: LeadQualityLevel) {
  return QUALITY_LABEL[level];
}

const NETWORK_KIND: Record<string, string> = {
  ISP: "internet de casa ou celular",
  DATACENTER: "servidor/VPN",
  LOCAL: "rede local",
  UNKNOWN: "não identificada",
};

/** "Vivo (BR) · internet de casa ou celular". */
export function signalNetworkLabel(event: LeadSignalEvent) {
  if (!event.network) return null;
  const { org, country, kind } = event.network;
  const where = [org, country && `(${country})`].filter(Boolean).join(" ");
  return [where, NETWORK_KIND[kind] ?? kind].filter(Boolean).join(" · ");
}

/** "Celular · 412x915 · America/Sao_Paulo · 8 núcleos". */
export function signalDeviceLabel(event: LeadSignalEvent) {
  const d = event.device;
  if (!d) return null;
  return [
    d.mobile == null ? null : d.mobile ? "Celular" : "Computador",
    d.model,
    d.screen && `tela ${d.screen}`,
    d.timezone,
    d.cores && `${d.cores} núcleos`,
    d.memoryGb && `${d.memoryGb} GB`,
    d.webdriver && "automação ligada (webdriver)",
  ]
    .filter(Boolean)
    .join(" · ");
}

function seconds(ms: number) {
  return ms < 60_000
    ? `${(ms / 1000).toFixed(1).replace(".", ",")} s`
    : `${Math.round(ms / 60_000)} min`;
}

/** "Enviou em 42 s · 120 toques · 3 campos digitados, 1 colado". */
export function signalBehaviorLabel(event: LeadSignalEvent) {
  const b = event.behavior;
  if (!b) return null;
  const fields = Object.values(b.fields ?? {});
  const typed = fields.filter((f) => f.keys > 0).length;
  const pasted = fields.filter((f) => f.pastes > 0).length;
  const autofill = fields.filter((f) => f.autofill && f.keys === 0).length;
  const interactions = (b.touches ?? 0) + (b.pointerMoves ?? 0);
  return [
    b.fillMs != null && `enviou ${seconds(b.fillMs)} depois de abrir`,
    `${interactions} ${b.touches ? "toques/movimentos" : "movimentos do mouse"}`,
    fields.length > 0 &&
      [
        typed && `${typed} campo(s) digitado(s)`,
        pasted && `${pasted} colado(s)`,
        autofill && `${autofill} preenchido(s) pelo navegador`,
      ]
        .filter(Boolean)
        .join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** "3ª visita · 7 páginas · desde 02/12". */
export function signalVisitLabel(event: LeadSignalEvent, formatDay: (iso: string) => string) {
  const v = event.visit;
  if (!v) return null;
  return [
    v.visits && `${v.visits}ª visita`,
    v.pagesSeen && `${v.pagesSeen} página(s) vista(s)`,
    v.firstVisitAt && `desde ${formatDay(v.firstVisitAt)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
