import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const SYNC_DATE_KEY = "@tcl_last_sync_date";
const STORAGE_PREFIX = "@tcl_data_";

const CHUNK_SIZE = 500;

const LARGE_DATA_KEYS = [
  "parties",
  "items",
  "packageDetails",
  "packageDetails2",
  "stockUpdate",
];

function isLargeKey(key: string): boolean {
  return LARGE_DATA_KEYS.includes(key);
}

let idbStore: any = null;

async function getIdbStore() {
  if (idbStore) return idbStore;
  const idb = await import("idb-keyval");
  idbStore = idb;
  return idbStore;
}

const storage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === "web") {
      const idb = await getIdbStore();
      const val = await idb.get(key);
      return val ?? null;
    }
    return AsyncStorage.getItem(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
      const idb = await getIdbStore();
      await idb.set(key, value);
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  async removeItem(key: string): Promise<void> {
    if (Platform.OS === "web") {
      const idb = await getIdbStore();
      await idb.del(key);
      return;
    }
    await AsyncStorage.removeItem(key);
  },
  async multiSet(pairs: [string, string][]): Promise<void> {
    if (Platform.OS === "web") {
      const idb = await getIdbStore();
      await idb.setMany(pairs.map(([k, v]: [string, string]) => [k, v]));
      return;
    }
    await AsyncStorage.multiSet(pairs);
  },
  async multiGet(keys: string[]): Promise<readonly [string, string | null][]> {
    if (Platform.OS === "web") {
      const idb = await getIdbStore();
      const values = await idb.getMany(keys);
      return keys.map((k: string, i: number) => [k, values[i] ?? null] as [string, string | null]);
    }
    return AsyncStorage.multiGet(keys);
  },
  async multiRemove(keys: string[]): Promise<void> {
    if (Platform.OS === "web") {
      const idb = await getIdbStore();
      await idb.delMany(keys);
      return;
    }
    await AsyncStorage.multiRemove(keys);
  },
  async getAllKeys(): Promise<readonly string[]> {
    if (Platform.OS === "web") {
      const idb = await getIdbStore();
      return idb.keys();
    }
    return AsyncStorage.getAllKeys();
  },
};

export async function saveData(key: string, data: unknown): Promise<void> {
  try {
    if (!Array.isArray(data) || !isLargeKey(key)) {
      const json = JSON.stringify(data);
      console.log(`[Storage] Saving ${key}: ${json.length} bytes (single key)`);
      await storage.setItem(`${STORAGE_PREFIX}${key}`, json);
      return;
    }

    const oldMeta = await storage.getItem(`${STORAGE_PREFIX}${key}_meta`);
    if (oldMeta) {
      try {
        const { chunks: oldChunks } = JSON.parse(oldMeta);
        const keysToRemove: string[] = [];
        for (let i = 0; i < oldChunks; i++) {
          keysToRemove.push(`${STORAGE_PREFIX}${key}_chunk_${i}`);
        }
        keysToRemove.push(`${STORAGE_PREFIX}${key}_meta`);
        if (keysToRemove.length > 0) {
          await storage.multiRemove(keysToRemove);
          console.log(`[Storage] ${key}: cleared ${keysToRemove.length} old keys before saving`);
        }
      } catch {}
    }

    const chunks = Math.ceil(data.length / CHUNK_SIZE);
    const pairs: [string, string][] = [];

    let totalBytes = 0;
    for (let i = 0; i < chunks; i++) {
      const chunk = data.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      const chunkJson = JSON.stringify(chunk);
      totalBytes += chunkJson.length;
      pairs.push([`${STORAGE_PREFIX}${key}_chunk_${i}`, chunkJson]);
    }

    pairs.push([`${STORAGE_PREFIX}${key}_meta`, JSON.stringify({ chunks, total: data.length })]);
    console.log(`[Storage] Saving ${key}: ${data.length} records in ${chunks} chunks (${(totalBytes / 1024 / 1024).toFixed(1)}MB)`);

    await storage.multiSet(pairs);
    console.log(`[Storage] ${key}: saved successfully`);
  } catch (error: any) {
    console.error(`[Storage] SAVE ERROR for ${key}: ${error.message}`);
    throw error;
  }
}

export async function loadData<T = unknown>(key: string): Promise<T | null> {
  try {
    if (!isLargeKey(key)) {
      const json = await storage.getItem(`${STORAGE_PREFIX}${key}`);
      if (!json) {
        console.log(`[Storage] ${key}: not found in storage`);
        return null;
      }
      const data = JSON.parse(json) as T;
      console.log(`[Storage] ${key}: loaded (${json.length} bytes)`);
      return data;
    }

    const metaJson = await storage.getItem(`${STORAGE_PREFIX}${key}_meta`);
    if (!metaJson) {
      console.log(`[Storage] ${key}: no meta found (not synced yet)`);
      return null;
    }

    const { chunks, total } = JSON.parse(metaJson);
    const chunkKeys = Array.from({ length: chunks }, (_, i) => `${STORAGE_PREFIX}${key}_chunk_${i}`);
    const results = await storage.multiGet(chunkKeys);

    const allData: any[] = [];
    let loadedChunks = 0;
    for (const [, value] of results) {
      if (value) {
        const parsed = JSON.parse(value);
        allData.push(...parsed);
        loadedChunks++;
      }
    }

    console.log(`[Storage] ${key}: loaded ${allData.length}/${total} records from ${loadedChunks}/${chunks} chunks`);
    return allData as T;
  } catch (error: any) {
    console.error(`[Storage] LOAD ERROR for ${key}: ${error.message}`);
    return null;
  }
}

export async function isSyncNeeded(): Promise<boolean> {
  try {
    const lastSync = await storage.getItem(SYNC_DATE_KEY);
    if (!lastSync) return true;
    const today = new Date().toISOString().split("T")[0];
    const lastSyncDate = lastSync.split("T")[0];
    return today !== lastSyncDate;
  } catch {
    return true;
  }
}

export async function getLastSyncDate(): Promise<string | null> {
  return storage.getItem(SYNC_DATE_KEY);
}

export async function setLastSyncDate(): Promise<void> {
  await storage.setItem(SYNC_DATE_KEY, new Date().toISOString());
}

export async function clearAllData(): Promise<void> {
  const allKeys = await storage.getAllKeys();
  const tclKeys = (allKeys as string[]).filter(
    (k) => k.startsWith(STORAGE_PREFIX) || k === SYNC_DATE_KEY
  );
  if (tclKeys.length > 0) {
    await storage.multiRemove(tclKeys);
  }
}
