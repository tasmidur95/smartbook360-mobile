/** Small persistent key/value storage (per-device preferences and the day's register). Never holds tokens. */
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/** localStorage, tolerating private windows and blocked site data. */
export class LocalKeyValueStore implements KeyValueStore {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Nothing to do: the app works without it.
    }
  }
}

export const readJson = <T,>(store: KeyValueStore, key: string): T | null => {
  try {
    return JSON.parse(store.get(key) ?? "null") as T | null;
  } catch {
    return null;
  }
};
