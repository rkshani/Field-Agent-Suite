import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { syncAllData, SyncProgress } from "@/lib/masterDataApi";
import { isSyncNeeded, loadData, getLastSyncDate, clearAllData } from "@/lib/masterDataStorage";
import { useAuth } from "@/context/AuthContext";

interface MasterDataState {
  isReady: boolean;
  isSyncing: boolean;
  syncProgress: SyncProgress | null;
  lastSynced: string | null;
  syncErrors: string[];
  syncAll: () => Promise<void>;
}

const MasterDataContext = createContext<MasterDataState>({
  isReady: false,
  isSyncing: false,
  syncProgress: null,
  lastSynced: null,
  syncErrors: [],
  syncAll: async () => {},
});

export function MasterDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.username || "1013";
  const [isReady, setIsReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [syncErrors, setSyncErrors] = useState<string[]>([]);
  const initRef = useRef(false);

  const syncAll = useCallback(async () => {
    setIsSyncing(true);
    setSyncErrors([]);
    setSyncProgress({ step: 0, total: 8, label: "Preparing..." });

    try {
      const result = await syncAllData(userId, (progress) => {
        setSyncProgress(progress);
      });

      if (result.errors.length > 0) {
        console.warn("Sync completed with errors:", result.errors);
        setSyncErrors(result.errors);
      }

      const syncDate = await getLastSyncDate();
      setLastSynced(syncDate);
    } catch (error) {
      console.error("Sync failed:", error);
      setSyncErrors(["Sync failed completely"]);
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
      setIsReady(true);
    }
  }, [userId]);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    (async () => {
      try {
        const needsSync = await isSyncNeeded();
        const syncDate = await getLastSyncDate();
        setLastSynced(syncDate);

        if (needsSync) {
          await syncAll();
        } else {
          setIsReady(true);
        }
      } catch {
        setIsReady(true);
      }
    })();
  }, [syncAll]);

  return (
    <MasterDataContext.Provider
      value={{ isReady, isSyncing, syncProgress, lastSynced, syncErrors, syncAll }}
    >
      {children}
    </MasterDataContext.Provider>
  );
}

export function useMasterData() {
  return useContext(MasterDataContext);
}
