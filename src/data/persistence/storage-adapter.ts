export interface StorageAdapter {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => { ok: true } | { ok: false; error: string };
  removeItem: (key: string) => void;
}

const memoryFallback = new Map<string, string>();

export const browserStorageAdapter: StorageAdapter = {
  getItem(key) {
    if (typeof window === "undefined") {
      return memoryFallback.get(key) ?? null;
    }
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },

  setItem(key, value) {
    if (typeof window === "undefined") {
      memoryFallback.set(key, value);
      return { ok: true };
    }
    try {
      window.localStorage.setItem(key, value);
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Browser storage quota exceeded or blocked";
      return { ok: false, error: message };
    }
  },

  removeItem(key) {
    if (typeof window === "undefined") {
      memoryFallback.delete(key);
      return;
    }
    try {
      window.localStorage.removeItem(key);
    } catch {
      memoryFallback.delete(key);
    }
  },
};

export function resetMemoryFallbackForTests() {
  memoryFallback.clear();
}
