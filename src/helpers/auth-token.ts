import { STORAGE_KEYS } from "@/constants/storage-keys";
import { safeStorage } from "@/helpers/safe-storage";

type Listener = () => void;

const listeners = new Set<Listener>();
/**
 * "Ver como o parceiro" (admin): a read-only partner token kept in THIS tab
 * only (sessionStorage). On a host that serves every area (localhost, the
 * Vercel address) the admin's own token lives in the same localStorage: the
 * preview must never overwrite it, nor follow the other tabs.
 */
const viewAsStore = {
  get(): string | null {
    try {
      return window.sessionStorage.getItem(STORAGE_KEYS.viewAsToken);
    } catch {
      return null;
    }
  },
  set(token: string | null) {
    try {
      if (token) window.sessionStorage.setItem(STORAGE_KEYS.viewAsToken, token);
      else window.sessionStorage.removeItem(STORAGE_KEYS.viewAsToken);
    } catch {
      // No sessionStorage: the preview lasts until the tab reloads.
    }
  },
};

let viewAs = typeof window === "undefined" ? false : viewAsStore.get() !== null;
let current: string | null =
  (typeof window === "undefined" ? null : viewAsStore.get()) ??
  safeStorage.get(STORAGE_KEYS.authToken);

function emit() {
  listeners.forEach((listener) => listener());
}

/**
 * Bearer token store. Lives outside React so the HTTP client can read it, and
 * exposes subscribe/getSnapshot for `useSyncExternalStore`.
 */
export const authToken = {
  get: () => current,
  set(token: string) {
    if (viewAs) {
      viewAs = false;
      viewAsStore.set(null);
    }
    current = token;
    safeStorage.set(STORAGE_KEYS.authToken, token);
    emit();
  },
  clear() {
    if (viewAs) {
      // Leaving the preview never logs the admin out of their own session.
      viewAs = false;
      viewAsStore.set(null);
      current = null;
      emit();
      return;
    }
    if (current === null) return;
    current = null;
    safeStorage.remove(STORAGE_KEYS.authToken);
    emit();
  },
  /**
   * Another tab wrote the token (login, logout, account switch): adopt it in
   * memory without writing storage back. See `useCrossTabSession`.
   */
  adopt(token: string | null) {
    if (viewAs || token === current) return;
    current = token;
    emit();
  },
  /** "Ver como o parceiro": this tab only, read only, ends with `clear`. */
  startViewAs(token: string) {
    viewAs = true;
    viewAsStore.set(token);
    current = token;
    emit();
  },
  isViewAs: () => viewAs,
  /** The storage key, for the cross-tab `storage` listener. */
  storageKey: STORAGE_KEYS.authToken,
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
