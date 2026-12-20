// Browser storage, following special's pattern (design 3.3, 6.1, 11.1): every call is wrapped,
// nothing throws, and a failure leaves the app working in memory. Production logs nothing
// (no-console); the DEV pill lists what happened from `storageNotes`.

export type StorageNote = "storage unavailable" | "storage write failed" | "bag storage reset" | "saved storage reset";

/** What went wrong with storage in this session, for the DEV pill. Never shown to customers. */
export const storageNotes = new Set<StorageNote>();

type Area = "local" | "session";

function area(which: Area): Storage | null {
  try {
    return which === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    // SecurityError: storage is disabled in this browser or WebView.
    storageNotes.add("storage unavailable");
    return null;
  }
}

/** The stored string, or null when the key is missing or storage can't be read. */
export function readKey(key: string, which: Area = "local"): string | null {
  const store = area(which);
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    storageNotes.add("storage unavailable");
    return null;
  }
}

/** False when the write failed (QuotaExceededError, SecurityError); the state stays in memory. */
export function writeKey(key: string, value: string, which: Area = "local"): boolean {
  const store = area(which);
  if (!store) return false;
  try {
    store.setItem(key, value);
    return true;
  } catch {
    storageNotes.add("storage write failed");
    return false;
  }
}

export function removeKey(key: string, which: Area = "local"): void {
  const store = area(which);
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Storage became unavailable; there is nothing left to clean up.
  }
}

/** A parsed JSON value, or undefined when the text isn't JSON. */
export function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
