import { STORAGE_KEYS } from "@/constants/storage-keys";
import { safeStorage } from "@/helpers/safe-storage";

type Listener = () => void;

const listeners = new Set<Listener>();
let current: string | null = safeStorage.get(STORAGE_KEYS.authToken);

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
    current = token;
    safeStorage.set(STORAGE_KEYS.authToken, token);
    emit();
  },
  clear() {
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
    if (token === current) return;
    current = token;
    emit();
  },
  /** The storage key, for the cross-tab `storage` listener. */
  storageKey: STORAGE_KEYS.authToken,
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
