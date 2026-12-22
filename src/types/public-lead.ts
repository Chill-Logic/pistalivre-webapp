import type { SelectOption } from "@/helpers/select";

/** What /quero-alugar and /questionario show before anyone says who they are. */
export type LeadFormInfo = {
  companyName: string;
  models: { id: string; label: string }[];
  /** Cloudflare Turnstile ("não sou robô"); null = the challenge is off. */
  turnstileSiteKey?: string | null;
};

/** One visit's campaign attribution (UTMs, referrer, landing). */
export type LeadTouch = {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
  referrer: string;
  landing: string;
  touchAt: string;
};

export type StartQuestionnaireInput = {
  name: string;
  phone: string;
  email: string | null;
  desiredModelId: string | null;
  desiredVehicle: string | null;
  ref: string | null;
  /** Honeypot: people never fill it. */
  website: string;
  /** Cloudflare Turnstile token, when the challenge is on. */
  turnstileToken?: string | null;
  first: LeadTouch;
  last: LeadTouch;
};

export type QuestionnaireStep = "QUALIFICATION" | "PLANS" | "REGISTRATION" | "DONE";

/** A plan as the customer reads it: price and terms formatted by the server. */
export type QuestionnairePlan = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  terms: string;
  highlights: string[];
  ownershipAtEnd: boolean;
};

export type QuestionnaireState = {
  step: QuestionnaireStep;
  firstName: string | null;
  options: {
    workApps: string[];
    appsExperience: SelectOption[];
    incomeType: SelectOption[];
    maritalStatus: string[];
    defaultNationality: string;
  };
  plans: QuestionnairePlan[];
  fleet: { label: string; mileage: number | null }[];
  plan: QuestionnairePlan | null;
  defaults: { name: string; email: string; phone: string };
  whatsappUrl: string | null;
};

export type QualificationInput = {
  workApps: string[];
  appsExperience: string;
  incomeType: string;
  wantsOwnVehicle: boolean;
};

/** Step 3: the same fields as the staff's customer form (+ the CNH). */
export type RegistrationInput = {
  name: string;
  email: string;
  phone: string;
  document: string;
  birthDate: string;
  nationality: string;
  maritalStatus: string;
  profession: string;
  rg: string;
  zip: string;
  addressLine: string;
  addressNumber: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  driverLicense: string;
  driverLicenseIssuedAt: string;
  driverLicenseValidUntil: string;
  cnhFile: File | null;
};

/** /pre-cadastro: what the form needs before sending (no login). */
export type PreRegistrationInfo = {
  companyName: string;
  options: { maritalStatus: string[]; defaultNationality: string };
  /** Cloudflare Turnstile ("não sou robô"); null = the challenge is off. */
  turnstileSiteKey?: string | null;
};

/** The registration with everything the contract needs, plus the documents. */
export type PreRegistrationInput = RegistrationInput & {
  /** Cloudflare Turnstile token, when the challenge is on. */
  turnstileToken?: string | null;
  proofOfAddressFile: File | null;
  otherFiles: File[];
};

/** Where the person came from (campaign link `?ref=`, first and last touch). */
export type PreRegistrationAttribution = { first: LeadTouch; last: LeadTouch; ref: string };

/** How one field was filled (keyed by its label). */
export type FieldBehavior = {
  ms: number;
  keys: number;
  pastes: number;
  autofill: boolean;
  deletes: number;
};

/**
 * What the browser tells about itself with no permission prompt, sent along
 * with the public forms (lead quality in the CRM). See helpers/client-signals.
 */
export type ClientSignals = {
  visitorId: string | null;
  deviceHash: string | null;
  device: {
    timezone: string | null;
    languages: string[] | null;
    screen: string | null;
    viewport: string | null;
    pixelRatio: number | null;
    cores: number | null;
    memoryGb: number | null;
    touchPoints: number | null;
    platform: string | null;
    model: string | null;
    platformVersion: string | null;
    mobile: boolean | null;
    connection: string | null;
    gpu: string | null;
    webdriver: boolean | null;
  } | null;
  behavior: {
    fillMs: number | null;
    firstInteractionMs: number | null;
    pointerMoves: number | null;
    touches: number | null;
    focusChanges: number | null;
    scrollDepth: number | null;
    fields: Record<string, FieldBehavior> | null;
  } | null;
  visit: { firstVisitAt: string | null; visits: number | null; pagesSeen: number | null } | null;
};
