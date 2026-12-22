import type { DocumentFile } from "@/types/document";
import type { ProposalStatus } from "@/types/proposal";

export type LeadStatus =
  | "NEW"
  | "CONTACTED"
  | "QUALIFYING"
  | "DOCUMENTS"
  | "CONTRACT"
  | "WON"
  | "LOST";

export type LeadFunnel = {
  byStatus: Record<LeadStatus, number>;
  bySource: { source: string; total: number; won: number }[];
  lostReasons: { code: string; label: string; count: number }[];
  /** Real leads discarded as invalid/duplicate (out of byStatus/bySource). */
  discarded: number;
};

export type LeadQualityLevel = "OK" | "ATTENTION" | "SUSPECT";

/** One reason behind the lead's score (computed by the server on read). */
export type LeadQualityFlag = {
  code: string;
  label: string;
  detail: string | null;
  weight: number;
  /** Alone it makes the lead suspect. */
  strong: boolean;
};

export type LeadQuality = {
  /** 0–100 (100 = nothing odd). */
  score: number;
  level: LeadQualityLevel;
  flags: LeadQualityFlag[];
};

export type LeadDiscardReason = "INVALID" | "DUPLICATE";

export type LeadListItem = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  status: LeadStatus;
  /** Sandbox lead: out of every metric. */
  isTest: boolean;
  interest: string | null;
  /** utm source, or "direto". */
  source: string;
  campaign: string | null;
  campaignLabel: string | null;
  customerId: string | null;
  reopenedFromId: string | null;
  createdAt: string;
  /** Null when the server didn't assess it. */
  quality: LeadQuality | null;
};

export type LostReason = { code: string; label: string };

export type Touch = {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  referrer: string | null;
  landing: string | null;
  touchAt: string | null;
};

export type LeadActivity = {
  id: string;
  type: string;
  /** For STATUS_CHANGE: the new status code. */
  note: string | null;
  createdByName: string | null;
  createdAt: string;
  documents: DocumentFile[];
};

/** A proposal issued to the lead (its PDF belongs to the lead). */
export type LeadProposal = {
  id: string;
  status: ProposalStatus;
  rejectionReason: string | null;
  /** Frozen snapshot, RAW: never render it without sanitizing. */
  renderedHtml: string;
  document: DocumentFile | null;
  createdAt: string;
};

export type LeadChainLink = {
  id: string;
  name: string;
  status: LeadStatus;
  lostReasons: LostReason[];
  lostReason: string | null;
  reopenReason: string | null;
  createdAt: string;
  /** The lead being viewed. */
  current: boolean;
};

export type LeadDetail = LeadListItem & {
  desiredModelId: string | null;
  desiredVehicle: string | null;
  notes: string | null;
  lostReasons: LostReason[];
  lostReason: string | null;
  reopenReason: string | null;
  qualification: {
    workApps: string[];
    appsExperience: string | null;
    appsExperienceLabel: string | null;
    incomeType: string | null;
    incomeTypeLabel: string | null;
    wantsOwnVehicle: boolean | null;
    qualifiedAt: string | null;
  } | null;
  first: Touch;
  last: Touch;
  updatedAt: string;
  interestedPlan: {
    id: string;
    name: string;
    rate: number;
    ratePeriod: string;
    durationMonths: number | null;
  } | null;
  questionnaire: {
    step: string;
    submittedAt: string | null;
    expiresAt: string;
    expired: boolean;
    /** Only while the session is still open. */
    link: string | null;
  } | null;
  activities: LeadActivity[];
  proposals: LeadProposal[];
  chain: LeadChainLink[];
  technical: LeadTechnical;
};

/** One public submission: what the server and the browser saw. */
export type LeadSignalEvent = {
  id: string;
  event: string;
  eventLabel: string;
  createdAt: string;
  /** Personal data already erased (retention). */
  anonymized: boolean;
  ip: string | null;
  network: {
    country: string | null;
    asn: number | null;
    org: string | null;
    kind: "ISP" | "DATACENTER" | "LOCAL" | "UNKNOWN";
  } | null;
  /** "Chrome 131 · Android 14". */
  browser: string | null;
  userAgent: string | null;
  acceptLanguage: string | null;
  visitorId: string | null;
  deviceHash: string | null;
  device: {
    timezone?: string | null;
    languages?: string[] | null;
    screen?: string | null;
    viewport?: string | null;
    pixelRatio?: number | null;
    cores?: number | null;
    memoryGb?: number | null;
    touchPoints?: number | null;
    platform?: string | null;
    model?: string | null;
    platformVersion?: string | null;
    mobile?: boolean | null;
    connection?: string | null;
    gpu?: string | null;
    webdriver?: boolean | null;
  } | null;
  behavior: {
    fillMs?: number | null;
    firstInteractionMs?: number | null;
    pointerMoves?: number | null;
    touches?: number | null;
    focusChanges?: number | null;
    scrollDepth?: number | null;
    fields?: Record<
      string,
      { ms: number; keys: number; pastes: number; autofill: boolean; deletes: number }
    > | null;
  } | null;
  visit: {
    firstVisitAt?: string | null;
    visits?: number | null;
    pagesSeen?: number | null;
  } | null;
};

/** Another lead tied to this one (same device, internet, phone or e-mail). */
export type LeadLinked = {
  id: string;
  name: string;
  phone: string | null;
  status: LeadStatus;
  isTest: boolean;
  createdAt: string;
  reasons: string[];
  qualityLevel: LeadQualityLevel | null;
};

/** "Ficha técnica": where the lead came from and how (staff only). */
export type LeadTechnical = {
  entryChannel: { code: string; label: string };
  events: LeadSignalEvent[];
  linked: LeadLinked[];
  /** DB-IP attribution (license). */
  networkSource: string;
  /** Block on the public forms (since API 1.98.0). */
  block?: LeadBlockState;
};

/** An active block on the public forms (IP for 90 days, or the browser id). */
export type PublicBlock = {
  id: string;
  kind: "IP" | "VISITOR";
  kindLabel: string;
  value: string;
  reason: string | null;
  sourceLeadId: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type LeadBlockState = {
  /** Blocked now (matching this lead's IPs/browser ids). */
  active: PublicBlock[];
  /** How many IPs/browser ids "Bloquear" would block for this lead. */
  keys: number;
  /** Leads tied by the same device/internet (never by phone/e-mail)... */
  linkedLeads: number;
  /** ...and the extra IPs/browser ids they add. */
  linkedKeys: number;
};

export type LeadFilters = {
  page: number;
  pageSize: number;
  q: string;
  status: LeadStatus | "";
  /** "" = real leads only (API default) | "test" | "all". */
  test: "" | "test" | "all";
  /** "" = all | SUSPECT | FLAGGED (anything not OK). */
  quality: "" | "SUSPECT" | "FLAGGED";
};

/** Vocabularies of the CRM forms (GET /crm/options). */
export type CrmOptions = {
  /** Where a staff-created lead came from (becomes its attribution). */
  origins: { key: string; label: string }[];
  /** Stages a lead can be moved to — never LOST (that's /lost, with reasons). */
  statuses: LeadStatus[];
  /** SDR activity types (STATUS_CHANGE is automatic). */
  activityTypes: string[];
  lostReasons: LostReason[];
  workApps: string[];
  appsExperience: { code: string; label: string }[];
  incomeTypes: { code: string; label: string }[];
  /** Where a campaign link is published: presets for utm source/medium. */
  channels: CampaignChannel[];
};

/** A campaign-link channel; "outro" comes with empty source/medium. */
export type CampaignChannel = {
  key: string;
  label: string;
  utmSource: string;
  utmMedium: string;
};

/** A trackable link; `url` is the short link to publish (`/l/<code>`). */
export type CampaignLink = {
  id: string;
  code: string;
  url: string;
  label: string;
  channel: string;
  channelLabel: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string | null;
  utmContent: string | null;
  /** Sandbox: every lead that comes through it is a test lead. */
  isTest: boolean;
  active: boolean;
  createdAt: string;
};

/** POST /crm/campaign-links — the channel preset fills source/medium. */
export type CampaignLinkInput = {
  label: string;
  channel: string;
  utmCampaign: string;
  utmSource: string;
  utmMedium: string;
  utmContent: string | null;
  isTest: boolean;
};

/** POST /crm/leads — an OUTBOUND lead registered by the staff. */
export type LeadInput = {
  name: string;
  phone: string;
  email: string | null;
  /** A catalog model; otherwise the free text goes in `desiredVehicle`. */
  desiredModelId: string | null;
  desiredVehicle: string | null;
  origin: string;
  note: string | null;
};

export type LeadActivityInput = { type: string; note: string | null };
