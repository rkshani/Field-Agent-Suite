import { Platform } from "react-native";
import { getApiUrl } from "./query-client";
import { saveData, setLastSyncDate } from "./masterDataStorage";

const TAJ_BASE = "https://www.hisaab.org/tclorder_apis/taj_api.php";
const TCL_BASE = "https://www.hisaab.org/tclorder_apis/order_web_api_z.php";

function getProxyBaseUrl(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const origin = window.location.origin;
    return origin.includes(":8081") ? origin.replace(":8081", ":5000") : origin;
  }
  return getApiUrl().replace(/\/$/, "");
}

const SYNC_STEPS = [
  { key: "packageDetails", label: "Package Details", directUrl: `${TAJ_BASE}?getPackageDetails=1`, proxyEndpoint: "/api/tcl/package-details", needsUserId: true },
  { key: "packageDetails2", label: "Package Details 2", directUrl: `${TAJ_BASE}?getPackageDetails2=1`, proxyEndpoint: "/api/tcl/package-details2", needsUserId: true },
  { key: "packages", label: "Packages", directUrl: `${TAJ_BASE}?getPackages=1`, proxyEndpoint: "/api/tcl/packages", needsUserId: true },
  { key: "stores", label: "Stores", directUrl: `${TAJ_BASE}?getStore=1`, proxyEndpoint: "/api/tcl/stores", needsUserId: false },
  { key: "goodsAgency", label: "Goods Agency", directUrl: `${TCL_BASE}?get_goodsagency=1`, proxyEndpoint: "/api/tcl/goods-agency", needsUserId: false },
  { key: "parties", label: "Parties", directUrl: `${TAJ_BASE}?getParty=1`, proxyEndpoint: "/api/tcl/parties", needsUserId: true },
  { key: "items", label: "Items", directUrl: `${TAJ_BASE}?getItems=1`, proxyEndpoint: "/api/tcl/items", needsUserId: true },
  { key: "storeReorder", label: "Store Reorder", directUrl: `${TAJ_BASE}?getitemstorereorder=1`, proxyEndpoint: "/api/tcl/store-reorder", needsUserId: false },
  { key: "stockUpdate", label: "Stock Update", directUrl: `${TAJ_BASE}?getstockupdate2=1`, proxyEndpoint: "/api/tcl/stock-update", needsUserId: false },
];

export { SYNC_STEPS };

export type SyncProgress = {
  step: number;
  total: number;
  label: string;
};

function buildUrl(step: typeof SYNC_STEPS[number], userId?: string): string {
  if (Platform.OS === "web") {
    const baseUrl = getProxyBaseUrl();
    let url = `${baseUrl}${step.proxyEndpoint}`;
    if (userId && step.needsUserId) {
      url += `?userid=${userId}`;
    }
    return url;
  }
  let url = step.directUrl;
  if (userId && step.needsUserId) {
    url += `&userid=${userId}`;
  }
  return url;
}

async function fetchData(step: typeof SYNC_STEPS[number], userId?: string): Promise<any[]> {
  const url = buildUrl(step, userId);
  console.log(`[Sync] Fetching ${step.key} from: ${url}`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const text = await response.text();
  if (!text || text.trim() === "" || text.trim() === "null") {
    throw new Error("Empty response");
  }

  console.log(`[Sync] ${step.key}: received ${text.length} bytes`);

  let data: any;
  try {
    data = JSON.parse(text);
  } catch (parseError: any) {
    throw new Error(`JSON parse failed (${text.length} bytes): ${parseError.message}`);
  }

  if (data && data.status === "success" && data.data && Array.isArray(data.data)) {
    return data.data;
  }
  if (data && data.data && Array.isArray(data.data)) {
    return data.data;
  }
  if (Array.isArray(data)) {
    return data;
  }
  throw new Error(`Unexpected format: ${typeof data}`);
}

async function fetchWithRetry(step: typeof SYNC_STEPS[number], userId?: string): Promise<any[]> {
  try {
    return await fetchData(step, userId);
  } catch (firstError: any) {
    console.warn(`[Sync] ${step.key} failed (attempt 1): ${firstError.message}. Retrying in 2s...`);
    await new Promise((r) => setTimeout(r, 2000));
    try {
      return await fetchData(step, userId);
    } catch (retryError: any) {
      console.error(`[Sync] ${step.key} failed (attempt 2): ${retryError.message}`);
      throw retryError;
    }
  }
}

export async function syncAllData(
  userId: string,
  onProgress?: (progress: SyncProgress) => void
): Promise<{ success: boolean; errors: string[] }> {
  const errors: string[] = [];
  const total = SYNC_STEPS.length;

  for (let i = 0; i < SYNC_STEPS.length; i++) {
    const step = SYNC_STEPS[i];

    onProgress?.({ step: i + 1, total, label: step.label });

    try {
      const data = await fetchWithRetry(
        step,
        step.needsUserId ? userId : undefined
      );

      if (data.length > 0) {
        console.log(`[Sync] ${step.key}: saving ${data.length} records...`);
        try {
          await saveData(step.key, data);
          console.log(`[Sync] ${step.key}: saved successfully (${data.length} records)`);
        } catch (saveError: any) {
          console.error(`[Sync] ${step.key}: SAVE FAILED - ${saveError.message}`);
          errors.push(`${step.label}: Save failed - ${saveError.message}`);
        }
      } else {
        errors.push(`${step.label}: No data received`);
      }
    } catch (error: any) {
      errors.push(`${step.label}: ${error.message}`);
    }
  }

  await setLastSyncDate();

  if (errors.length > 0) {
    console.warn(`[Sync] Completed with ${errors.length} errors:`, errors);
  } else {
    console.log("[Sync] All 9 APIs synced successfully!");
  }

  return {
    success: errors.length === 0,
    errors,
  };
}

export async function fetchDirectForCreateOrder(userId: string): Promise<{
  stores: any[];
  parties: any[];
  goodsAgency: any[];
  packages: any[];
  items: any[];
}> {
  const steps = SYNC_STEPS.filter((s) =>
    ["stores", "parties", "goodsAgency", "packages", "items"].includes(s.key)
  );

  const results: Record<string, any[]> = {};

  for (const step of steps) {
    try {
      const data = await fetchWithRetry(step, step.needsUserId ? userId : undefined);
      results[step.key] = data;
      console.log(`[CreateOrder Fallback] ${step.key}: fetched ${data.length} records`);
    } catch (e: any) {
      console.error(`[CreateOrder Fallback] ${step.key}: failed - ${e.message}`);
      results[step.key] = [];
    }
  }

  return {
    stores: results.stores || [],
    parties: results.parties || [],
    goodsAgency: results.goodsAgency || [],
    packages: results.packages || [],
    items: results.items || [],
  };
}
