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

async function fetchData(step: typeof SYNC_STEPS[number], userId?: string): Promise<any[]> {
  try {
    let url: string;

    if (Platform.OS === "web") {
      const baseUrl = getProxyBaseUrl();
      url = `${baseUrl}${step.proxyEndpoint}`;
      if (userId && step.needsUserId) {
        url += `?userid=${userId}`;
      }
    } else {
      url = step.directUrl;
      if (userId && step.needsUserId) {
        url += `&userid=${userId}`;
      }
    }

    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Fetch failed for ${step.key}: ${response.status}`);
      return [];
    }

    const text = await response.text();
    if (!text || text.trim() === "" || text.trim() === "null") {
      console.error(`Empty response for ${step.key}`);
      return [];
    }

    let data: any;
    try {
      data = JSON.parse(text);
    } catch (parseError: any) {
      console.error(`JSON parse error for ${step.key}:`, parseError.message, `(response length: ${text.length})`);
      return [];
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
    console.warn(`Unexpected data format for ${step.key}:`, typeof data);
    return [];
  } catch (error: any) {
    console.error(`Fetch error for ${step.key}:`, error.message);
    return [];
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
      const data = await fetchData(
        step,
        step.needsUserId ? userId : undefined
      );

      if (data.length > 0) {
        await saveData(step.key, data);
      } else {
        errors.push(`${step.label}: No data received`);
      }
    } catch (error: any) {
      errors.push(`${step.label}: ${error.message}`);
    }
  }

  await setLastSyncDate();

  return {
    success: errors.length === 0,
    errors,
  };
}
