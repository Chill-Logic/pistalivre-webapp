import { STORAGE_KEYS } from "@/constants/storage-keys";

/** A second failure within this window is not fixed by reloading again. */
const RELOAD_GUARD_MS = 60_000;

/**
 * A lazy page whose file no longer exists: after a deploy, an open tab still
 * asks for the old hashed chunks. Each browser words it differently.
 */
export function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS|ChunkLoadError|Loading chunk .* failed/i.test(
    message,
  );
}

function readReloadAt() {
  try {
    return Number(window.sessionStorage.getItem(STORAGE_KEYS.chunkReloadAt)) || 0;
  } catch {
    return 0;
  }
}

/** True when this tab has not just reloaded for the same reason (no loop). */
export function canReloadForChunk() {
  return Date.now() - readReloadAt() > RELOAD_GUARD_MS;
}

/** Reloads to fetch the current version, remembering it in this tab. */
export function reloadForChunk() {
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.chunkReloadAt, String(Date.now()));
  } catch {
    // No sessionStorage: without the guard a reload could loop, so don't.
    return false;
  }
  window.location.reload();
  return true;
}
