import { safeStorage } from "@/helpers/safe-storage";
import type { ClientSignals, FieldBehavior } from "@/types/public-lead";

/**
 * What the browser tells about itself WITHOUT any permission prompt: device
 * (timezone, screen, cores), a durable visitor id, and how the form was
 * filled (time, typed × pasted, pointer). Goes with the public forms so the
 * CRM can tell a person from junk. Never blocks a submission: everything here
 * is best effort and swallowed on error.
 */

const VISITOR_KEY = "pl_vid";
const VISIT_KEY = "pl_visit";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const MAX_FIELDS = 30;

type FieldState = FieldBehavior & { focusedAt: number | null };

type TrackerState = {
  startedAt: number;
  firstInteractionAt: number | null;
  pointerMoves: number;
  touches: number;
  focusChanges: number;
  scrollDepth: number;
  fields: Map<string, FieldState>;
  device: ClientSignals["device"] | null;
  deviceHash: string | null;
};

let tracker: TrackerState | null = null;

function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

/** A field's key: its label (as staff reads it), else name/id; trimmed. */
function fieldKey(el: Element): string | null {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) {
    return null;
  }
  if (el instanceof HTMLInputElement && ["hidden", "file", "submit", "button"].includes(el.type)) return null;
  const label =
    el.labels?.[0]?.textContent ?? el.getAttribute("aria-label") ?? el.name ?? el.id ?? "";
  const key = label.replace(/\s+/g, " ").replace(/[*:]/g, "").trim().slice(0, 40);
  return key || null;
}

function field(el: Element): FieldState | null {
  if (!tracker) return null;
  const key = fieldKey(el);
  if (!key) return null;
  let state = tracker.fields.get(key);
  if (!state) {
    if (tracker.fields.size >= MAX_FIELDS) return null;
    state = { ms: 0, keys: 0, pastes: 0, autofill: false, deletes: 0, focusedAt: null };
    tracker.fields.set(key, state);
  }
  return state;
}

function touchInteraction() {
  if (tracker && tracker.firstInteractionAt == null) tracker.firstInteractionAt = now();
}

function onPointer(event: PointerEvent) {
  if (!tracker) return;
  if (event.pointerType === "touch") tracker.touches += 1;
  else tracker.pointerMoves += 1;
  touchInteraction();
}

function onFocusIn(event: FocusEvent) {
  const state = event.target instanceof Element ? field(event.target) : null;
  if (!tracker || !state) return;
  tracker.focusChanges += 1;
  state.focusedAt = now();
  touchInteraction();
}

function onFocusOut(event: FocusEvent) {
  const state = event.target instanceof Element ? field(event.target) : null;
  if (!state || state.focusedAt == null) return;
  state.ms += Math.round(now() - state.focusedAt);
  state.focusedAt = null;
}

function onKeyDown(event: KeyboardEvent) {
  const state = event.target instanceof Element ? field(event.target) : null;
  if (!state) return;
  if (event.key === "Backspace" || event.key === "Delete") state.deletes += 1;
  else if (event.key.length === 1) state.keys += 1;
  touchInteraction();
}

function onPaste(event: ClipboardEvent) {
  const state = event.target instanceof Element ? field(event.target) : null;
  if (state) state.pastes += 1;
}

/** Chrome/Safari autofill fires an `input` without a key (inputType empty or "insertReplacementText"). */
function onInput(event: Event) {
  const state = event.target instanceof Element ? field(event.target) : null;
  if (!state) return;
  const inputType = (event as InputEvent).inputType;
  if (!inputType || inputType === "insertReplacementText") state.autofill = true;
}

function onScroll() {
  if (!tracker) return;
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const depth = max > 0 ? Math.min(1, window.scrollY / max) : 1;
  tracker.scrollDepth = Math.max(tracker.scrollDepth, Math.round(depth * 100) / 100);
}

function readDevice(): NonNullable<ClientSignals["device"]> {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string };
    userAgentData?: { mobile?: boolean; platform?: string };
  };
  let gpu: string | null = null;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") as WebGLRenderingContext | null;
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    if (gl && info) gpu = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)).slice(0, 160);
  } catch {
    /* no WebGL */
  }
  return {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
    languages: [...(navigator.languages ?? [navigator.language])].slice(0, 10).map((l) => l.slice(0, 20)),
    screen: `${screen.width}x${screen.height}`,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    pixelRatio: Math.round((window.devicePixelRatio || 1) * 100) / 100,
    cores: navigator.hardwareConcurrency ?? null,
    memoryGb: nav.deviceMemory ?? null,
    touchPoints: navigator.maxTouchPoints ?? null,
    platform: (nav.userAgentData?.platform ?? navigator.platform ?? "").slice(0, 60) || null,
    model: null,
    platformVersion: null,
    mobile: nav.userAgentData?.mobile ?? /Mobi|Android|iPhone/i.test(navigator.userAgent),
    connection: nav.connection?.effectiveType?.slice(0, 20) ?? null,
    gpu,
    webdriver: navigator.webdriver === true,
  };
}

/** Model and OS version (Chrome on Android): no prompt, just a promise. */
async function readHighEntropy(device: NonNullable<ClientSignals["device"]>) {
  const data = (navigator as Navigator & {
    userAgentData?: {
      getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string; platformVersion?: string }>;
    };
  }).userAgentData;
  if (!data?.getHighEntropyValues) return;
  try {
    const values = await data.getHighEntropyValues(["model", "platformVersion"]);
    device.model = values.model?.slice(0, 80) || null;
    device.platformVersion = values.platformVersion?.slice(0, 40) || null;
  } catch {
    /* refused: fine */
  }
}

/** A stable hash of the device traits (same phone, other browser profile = same hash). */
async function hashDevice(device: NonNullable<ClientSignals["device"]>): Promise<string | null> {
  try {
    if (!crypto?.subtle) return null;
    const traits = [
      device.timezone, device.screen, device.pixelRatio, device.cores, device.memoryGb,
      device.touchPoints, device.platform, device.model, device.gpu, device.languages?.join(","),
    ].join("|");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(traits));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

function readCookie(name: string): string | null {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/** Durable visitor id: cookie first, localStorage as a backup (either surviving keeps it). */
function visitorId(): string | null {
  try {
    const existing = readCookie(VISITOR_KEY) ?? safeStorage.get(VISITOR_KEY);
    const id = existing ?? (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);
    document.cookie = `${VISITOR_KEY}=${encodeURIComponent(id)}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
    safeStorage.set(VISITOR_KEY, id);
    return id.slice(0, 64);
  } catch {
    return null;
  }
}

type VisitRecord = { firstVisitAt: string; visits: number; pagesSeen: number; lastAt: number };

/** Visits (a new one after 30 min idle) and pages seen, kept in this browser. */
function countVisit(): VisitRecord | null {
  try {
    const raw = safeStorage.get(VISIT_KEY);
    const stored = raw ? (JSON.parse(raw) as VisitRecord) : null;
    const at = Date.now();
    const visit: VisitRecord = stored
      ? {
          ...stored,
          visits: stored.visits + (at - stored.lastAt > 30 * 60 * 1000 ? 1 : 0),
          pagesSeen: stored.pagesSeen + 1,
          lastAt: at,
        }
      : { firstVisitAt: new Date(at).toISOString(), visits: 1, pagesSeen: 1, lastAt: at };
    safeStorage.set(VISIT_KEY, JSON.stringify(visit));
    return visit;
  } catch {
    return null;
  }
}

/** Starts listening (once per page load). Safe to call many times. */
export function startClientSignals() {
  if (tracker || typeof window === "undefined") return;
  try {
    const device = readDevice();
    tracker = {
      startedAt: now(),
      firstInteractionAt: null,
      pointerMoves: 0,
      touches: 0,
      focusChanges: 0,
      scrollDepth: 0,
      fields: new Map(),
      device,
      deviceHash: null,
    };
    countVisit();
    const state = tracker;
    void readHighEntropy(device).then(async () => {
      state.deviceHash = await hashDevice(device);
    });
    const options = { capture: true, passive: true } as const;
    document.addEventListener("pointermove", onPointer, options);
    document.addEventListener("pointerdown", onPointer, options);
    document.addEventListener("focusin", onFocusIn, options);
    document.addEventListener("focusout", onFocusOut, options);
    document.addEventListener("keydown", onKeyDown, options);
    document.addEventListener("paste", onPaste, options);
    document.addEventListener("input", onInput, options);
    window.addEventListener("scroll", onScroll, { passive: true });
  } catch {
    tracker = null;
  }
}

/**
 * The signals of THIS submission: device + how this step was filled. Restarts
 * the behavior counters, so the next step (a multi-step form) is measured on
 * its own. `fillMs` counts from when the screen opened (or the last step),
 * not from the first keystroke: browser autofill makes the typing instant
 * for real people too, but nobody reads and sends in under 4 seconds.
 */
export function collectClientSignals(): ClientSignals | null {
  try {
    startClientSignals();
    if (!tracker) return null;
    const at = now();
    const visitRaw = safeStorage.get(VISIT_KEY);
    const visit = visitRaw ? (JSON.parse(visitRaw) as VisitRecord) : null;
    const fields: Record<string, FieldBehavior> = {};
    for (const [key, state] of tracker.fields) {
      const open = state.focusedAt != null ? at - state.focusedAt : 0;
      fields[key] = {
        ms: Math.round(state.ms + open),
        keys: state.keys,
        pastes: state.pastes,
        autofill: state.autofill,
        deletes: state.deletes,
      };
    }
    const signals: ClientSignals = {
      visitorId: visitorId(),
      deviceHash: tracker.deviceHash,
      device: tracker.device,
      behavior: {
        fillMs: Math.round(at - tracker.startedAt),
        firstInteractionMs:
          tracker.firstInteractionAt != null ? Math.round(tracker.firstInteractionAt - tracker.startedAt) : null,
        pointerMoves: tracker.pointerMoves,
        touches: tracker.touches,
        focusChanges: tracker.focusChanges,
        scrollDepth: tracker.scrollDepth,
        fields,
      },
      visit: visit ? { firstVisitAt: visit.firstVisitAt, visits: visit.visits, pagesSeen: visit.pagesSeen } : null,
    };
    tracker.startedAt = at;
    tracker.firstInteractionAt = null;
    tracker.pointerMoves = 0;
    tracker.touches = 0;
    tracker.focusChanges = 0;
    tracker.fields = new Map();
    return signals;
  } catch {
    return null;
  }
}
