import { Platform } from "react-native";
import { getApiUrl } from "./query-client";
import { loadData } from "./masterDataStorage";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

let _partyLookup: Map<string, string> | null = null;
let _partyLookupBuiltAt = 0;
let _packageLookup: Map<string, string> | null = null;
let _packageLookupBuiltAt = 0;
let _storeLookup: Map<string, string> | null = null;
let _storeLookupBuiltAt = 0;
const LOOKUP_TTL = 10 * 60 * 1000;

async function getPartyLookup(): Promise<Map<string, string>> {
  const now = Date.now();
  if (_partyLookup && now - _partyLookupBuiltAt < LOOKUP_TTL) {
    return _partyLookup;
  }
  try {
    const parties = await loadData<any[]>("parties");
    if (parties && parties.length > 0) {
      const map = new Map<string, string>();
      for (const p of parties) {
        map.set(String(p.id), p.name || p.partyname || "");
      }
      _partyLookup = map;
      _partyLookupBuiltAt = now;
      return map;
    }
  } catch {}
  return new Map();
}

async function getPackageLookup(): Promise<Map<string, string>> {
  const now = Date.now();
  if (_packageLookup && now - _packageLookupBuiltAt < LOOKUP_TTL) {
    return _packageLookup;
  }
  try {
    const packages = await loadData<any[]>("packages");
    if (packages && packages.length > 0) {
      const map = new Map<string, string>();
      for (const p of packages) {
        map.set(String(p.package_id), p.package_title || "");
      }
      _packageLookup = map;
      _packageLookupBuiltAt = now;
      return map;
    }
  } catch {}
  return new Map();
}

async function getStoreLookup(): Promise<Map<string, string>> {
  const now = Date.now();
  if (_storeLookup && now - _storeLookupBuiltAt < LOOKUP_TTL) {
    return _storeLookup;
  }
  try {
    const stores = await loadData<any[]>("stores");
    if (stores && stores.length > 0) {
      const map = new Map<string, string>();
      for (const s of stores) {
        map.set(String(s.storeid), s.storename || "");
        if (s.shortcode) {
          map.set(s.shortcode, s.storename || "");
        }
      }
      _storeLookup = map;
      _storeLookupBuiltAt = now;
      return map;
    }
  } catch {}
  return new Map();
}

export function invalidateMasterLookups() {
  _partyLookup = null;
  _partyLookupBuiltAt = 0;
  _packageLookup = null;
  _packageLookupBuiltAt = 0;
  _storeLookup = null;
  _storeLookupBuiltAt = 0;
}

export function invalidatePartyLookup() {
  _partyLookup = null;
  _partyLookupBuiltAt = 0;
}

interface RawOrder {
  id: string;
  orderby: string;
  invdate: string;
  partyid: string;
  package_id: string;
  remarks: string;
  status: string;
  booking_status: string;
  employeeid: string;
  localinvno: string;
  booking_type: string;
  localworkingstarted: string;
  orderuser: string;
  deliverypoint: string;
  goodsagency: string;
  delivery_party: string;
  approveddate: string | null;
  partiallysupplied: string;
  partyname: string | null;
  party_orders: string | null;
  goodsagency_id: string;
}

interface RawOrderItem {
  id: string;
  item_code: string;
  price: string;
  qty: string;
  disc_perc: string;
  total: string;
  item_name?: string;
}

function mapRawStatus(raw: RawOrder): OrderStatus {
  if (raw.approveddate && raw.approveddate !== "null" && raw.approveddate !== "") return "approved";
  if (raw.partiallysupplied === "1") return "partiallysupplied";
  if (raw.localworkingstarted === "1") return "processing";
  if (raw.status === "0" || raw.booking_status === "0") return "cancelled";
  return "outstanding";
}

function mapRawOrder(raw: RawOrder): Order {
  return {
    id: raw.id,
    orderNumber: raw.localinvno || raw.id,
    partyId: raw.partyid,
    partyName: raw.partyname && raw.partyname.trim() ? raw.partyname : `Party #${raw.partyid}`,
    packageId: raw.package_id || undefined,
    packageName: undefined,
    goodsAgencyId: raw.goodsagency_id || undefined,
    goodsAgencyName: raw.goodsagency && raw.goodsagency.trim() ? raw.goodsagency : undefined,
    storeName: undefined,
    bookingType: raw.booking_type || undefined,
    status: mapRawStatus(raw),
    items: [],
    grossAmount: 0,
    discountAmount: 0,
    netAmount: 0,
    subtotal: 0,
    discount: 0,
    tax: 0,
    total: 0,
    notes: raw.remarks || undefined,
    deliveryPoint: raw.deliverypoint || undefined,
    deliveryParty: raw.delivery_party || undefined,
    orderUser: raw.orderuser && raw.orderuser !== "0" ? raw.orderuser : undefined,
    createdAt: raw.invdate || new Date().toISOString(),
    updatedAt: raw.invdate || new Date().toISOString(),
  };
}

let _realOrdersCache: Order[] | null = null;
let _realOrdersFetchedAt = 0;
const CACHE_TTL = 5 * 60 * 1000;

function getProxyBaseUrl(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const origin = window.location.origin;
    if (origin.includes(":8081")) {
      return origin.replace(":8081", ":5000");
    }
    return getApiUrl().replace(/\/$/, "");
  }
  return getApiUrl().replace(/\/$/, "");
}

async function fetchRealOrders(employeeId: string): Promise<Order[]> {
  const now = Date.now();
  if (_realOrdersCache && now - _realOrdersFetchedAt < CACHE_TTL) {
    return _realOrdersCache;
  }
  const base = getProxyBaseUrl();
  const url = `${base}/api/tcl/orders?employeeid=${employeeId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const raw: RawOrder[] = await res.json();
  const orders = raw.map(mapRawOrder);

  const [partyLookup, packageLookup, storeLookup] = await Promise.all([
    getPartyLookup(),
    getPackageLookup(),
    getStoreLookup(),
  ]);

  for (const order of orders) {
    if (order.partyName.startsWith("Party #") && partyLookup.size > 0) {
      const realName = partyLookup.get(order.partyId);
      if (realName) order.partyName = realName;
    }
    if (order.packageId && packageLookup.size > 0) {
      const pkgName = packageLookup.get(order.packageId);
      if (pkgName) order.packageName = pkgName;
    }
    if (order.deliveryPoint && storeLookup.size > 0) {
      const stName = storeLookup.get(order.deliveryPoint);
      if (stName) order.storeName = stName;
    }
  }

  _realOrdersCache = orders;
  _realOrdersFetchedAt = now;
  return orders;
}

async function fetchOrderItems(orderId: string): Promise<OrderItem[]> {
  try {
    const base = getProxyBaseUrl();
    const url = `${base}/api/tcl/order-detail?orderid=${orderId}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const raw: RawOrderItem[] = await res.json();
    if (!Array.isArray(raw) || raw.length === 0) return [];
    return raw.map((item, idx) => ({
      id: item.id || String(idx),
      productId: item.item_code,
      productName: item.item_name || item.item_code,
      sku: item.item_code,
      quantity: parseFloat(item.qty) || 0,
      unitPrice: parseFloat(item.price) || 0,
      discountPct: parseFloat(item.disc_perc) || 0,
      discount: 0,
      total: parseFloat(item.total) || 0,
    }));
  } catch {
    return [];
  }
}

export type OrderStatus = "outstanding" | "processing" | "partiallysupplied" | "approved" | "cancelled";
export type PaymentStatus = "paid" | "unpaid" | "partial";

export interface User {
  id: string;
  username: string;
  name: string;
  role: "field_employee";
  area: string;
  phone: string;
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  area: string;
  ntn?: string;
  balance: number;
  creditLimit: number;
  bankAccounts: BankAccount[];
  createdAt: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discountPct?: number;
  discount: number;
  total: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  partyId: string;
  partyName: string;
  packageId?: string;
  packageName?: string;
  goodsAgencyId?: string;
  goodsAgencyName?: string;
  storeName?: string;
  bookingType?: string;
  status: OrderStatus;
  items: OrderItem[];
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  notes?: string;
  deliveryPoint?: string;
  deliveryParty?: string;
  orderUser?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Receipt {
  id: string;
  receiptNumber: string;
  partyId: string;
  partyName: string;
  amount: number;
  paymentMode: "cash" | "cheque" | "transfer" | "cod";
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface DepositEntry {
  id: string;
  depositNumber: string;
  bankName: string;
  amount: number;
  reference: string;
  depositDate: string;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  date: string;
  description: string;
  type: "debit" | "credit";
  amount: number;
  balance: number;
  reference: string;
  partyId: string;
  partyName: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  checkInTime: string;
  latitude: number;
  longitude: number;
  address: string;
  status: "present" | "absent";
}

const MOCK_USERS: User[] = [
  {
    id: "u1",
    username: "1013",
    name: "TCL Employee",
    role: "field_employee",
    area: "Field",
    phone: "03001234567",
  },
  {
    id: "u2",
    username: "ahmed",
    name: "Ahmed Khan",
    role: "field_employee",
    area: "Lahore Zone A",
    phone: "03001234567",
  },
  {
    id: "u3",
    username: "ali",
    name: "Ali Hassan",
    role: "field_employee",
    area: "Karachi Zone B",
    phone: "03211234567",
  },
];

const MOCK_PARTIES: Party[] = [
  {
    id: "p1",
    name: "Star Traders",
    phone: "03331234567",
    address: "Shop 12, Main Market",
    city: "Lahore",
    area: "Gulberg",
    ntn: "1234567-8",
    balance: 45000,
    creditLimit: 100000,
    bankAccounts: [
      {
        id: "ba1",
        bankName: "HBL",
        accountTitle: "Star Traders",
        accountNumber: "0123456789",
        iban: "PK36HABB0000000123456789",
      },
    ],
    createdAt: "2025-01-15T10:00:00Z",
  },
  {
    id: "p2",
    name: "Khan General Store",
    phone: "03451234567",
    address: "Plot 45, Commercial Area",
    city: "Lahore",
    area: "DHA",
    balance: 12500,
    creditLimit: 50000,
    bankAccounts: [],
    createdAt: "2025-01-20T10:00:00Z",
  },
  {
    id: "p3",
    name: "Mega Mart",
    phone: "03211234568",
    address: "Block C, Liberty Market",
    city: "Lahore",
    area: "Gulberg",
    ntn: "9876543-2",
    balance: -5000,
    creditLimit: 200000,
    bankAccounts: [
      {
        id: "ba2",
        bankName: "MCB",
        accountTitle: "Mega Mart Pvt Ltd",
        accountNumber: "9876543210",
        iban: "PK30MUCB1234567890",
      },
    ],
    createdAt: "2025-02-01T10:00:00Z",
  },
];

const MOCK_ORDERS: Order[] = [
  {
    id: "o1",
    orderNumber: "1",
    partyId: "p1",
    partyName: "Star Traders",
    packageName: "12% Package",
    goodsAgencyName: "NEW AFGHAN CARGO",
    storeName: "SP-Karachi",
    status: "approved",
    items: [
      { id: "oi1", productId: "pr1", productName: "TCL LED 32\"", sku: "2A", quantity: 2, unitPrice: 35000, discountPct: 10, discount: 7000, total: 63000 },
    ],
    grossAmount: 70000,
    discountAmount: 7000,
    netAmount: 63000,
    subtotal: 70000,
    discount: 7000,
    tax: 0,
    total: 63000,
    notes: "Urgent delivery",
    deliveryPoint: "SP-KARACHI",
    orderUser: "zeeshanjaved",
    createdAt: "2025-02-20T09:00:00Z",
    updatedAt: "2025-02-22T14:00:00Z",
  },
  {
    id: "o2",
    orderNumber: "2",
    partyId: "p2",
    partyName: "Khan General Store",
    status: "processing",
    items: [
      { id: "oi3", productId: "pr3", productName: "TCL LED 43\"", sku: "3B", quantity: 1, unitPrice: 55000, discountPct: 5, discount: 2750, total: 52250 },
    ],
    grossAmount: 55000,
    discountAmount: 2750,
    netAmount: 52250,
    subtotal: 55000,
    discount: 2750,
    tax: 0,
    total: 52250,
    createdAt: "2025-02-23T11:00:00Z",
    updatedAt: "2025-02-23T11:00:00Z",
  },
  {
    id: "o3",
    orderNumber: "3",
    partyId: "p3",
    partyName: "Mega Mart",
    status: "outstanding",
    items: [],
    grossAmount: 0,
    discountAmount: 0,
    netAmount: 0,
    subtotal: 0,
    discount: 0,
    tax: 0,
    total: 0,
    createdAt: "2025-02-24T10:00:00Z",
    updatedAt: "2025-02-24T10:00:00Z",
  },
];

const MOCK_RECEIPTS: Receipt[] = [
  {
    id: "r1",
    receiptNumber: "RCP-2025-001",
    partyId: "p1",
    partyName: "Star Traders",
    amount: 45000,
    paymentMode: "transfer",
    reference: "TRF-2345",
    notes: "Partial payment",
    createdAt: "2025-02-22T12:00:00Z",
  },
  {
    id: "r2",
    receiptNumber: "RCP-2025-002",
    partyId: "p3",
    partyName: "Mega Mart",
    amount: 100000,
    paymentMode: "cheque",
    reference: "CHQ-12345",
    createdAt: "2025-02-23T14:00:00Z",
  },
];

const MOCK_DEPOSITS: DepositEntry[] = [
  {
    id: "d1",
    depositNumber: "DEP-2025-001",
    bankName: "HBL",
    amount: 145000,
    reference: "HBL-DEP-5678",
    depositDate: "2025-02-22",
    createdAt: "2025-02-22T17:00:00Z",
  },
];

const MOCK_LEDGER: LedgerEntry[] = [
  { id: "l1", date: "2025-02-20", description: "Order #1", type: "debit", amount: 63000, balance: 63000, reference: "1", partyId: "p1", partyName: "Star Traders" },
  { id: "l2", date: "2025-02-22", description: "Receipt RCP-2025-001", type: "credit", amount: 45000, balance: 18000, reference: "RCP-2025-001", partyId: "p1", partyName: "Star Traders" },
];

const MOCK_ATTENDANCE: AttendanceRecord[] = [
  { id: "a1", date: "2025-02-24", checkInTime: "09:05 AM", latitude: 31.5204, longitude: 74.3587, address: "Gulberg III, Lahore", status: "present" },
  { id: "a2", date: "2025-02-23", checkInTime: "08:55 AM", latitude: 31.5204, longitude: 74.3587, address: "Gulberg III, Lahore", status: "present" },
];

export const MockAPI = {
  auth: {
    async login(username: string, password: string): Promise<{ user: User; token: string }> {
      await delay(800);
      const user = MOCK_USERS.find((u) => u.username === username);
      if (!user || (password !== username && password !== "password123")) {
        throw new Error("Invalid username or password");
      }
      return { user, token: `mock-token-${user.id}` };
    },

    async verifyOTP(otp: string): Promise<boolean> {
      await delay(500);
      return otp === "1234";
    },
  },

  orders: {
    async getAll(employeeId = "1013"): Promise<Order[]> {
      try {
        return await fetchRealOrders(employeeId);
      } catch (e) {
        console.warn("Real API failed, falling back to mock:", e);
        return [...MOCK_ORDERS];
      }
    },

    async getById(id: string, employeeId = "1013"): Promise<Order> {
      try {
        const orders = await fetchRealOrders(employeeId);
        const order = orders.find((o) => o.id === id);
        if (!order) throw new Error("Order not found");
        const items = await fetchOrderItems(id);
        const gross = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
        const disc = items.reduce((s, i) => s + (i.unitPrice * i.quantity * (i.discountPct || 0)) / 100, 0);
        const net = items.reduce((s, i) => s + i.total, 0);
        return {
          ...order,
          items,
          grossAmount: gross,
          discountAmount: disc,
          netAmount: net,
          subtotal: gross,
          discount: disc,
          total: net,
        };
      } catch (e: any) {
        if (e.message === "Order not found") throw e;
        console.warn("Real API failed, falling back to mock:", e);
        const order = MOCK_ORDERS.find((o) => o.id === id);
        if (!order) throw new Error("Order not found");
        return { ...order };
      }
    },

    async create(data: Omit<Order, "id" | "orderNumber" | "createdAt" | "updatedAt">): Promise<Order> {
      await delay(800);
      const newOrder: Order = {
        ...data,
        id: `o${Date.now()}`,
        orderNumber: String(MOCK_ORDERS.length + 1),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      MOCK_ORDERS.push(newOrder);
      _realOrdersCache = null;
      return newOrder;
    },

    async getCount(employeeId = "1013"): Promise<{ today: number; total: number; outstanding: number }> {
      try {
        const orders = await fetchRealOrders(employeeId);
        const today = new Date().toISOString().split("T")[0];
        const todayCount = orders.filter((o) => o.createdAt.startsWith(today)).length;
        const outstandingCount = orders.filter((o) => o.status === "outstanding").length;
        return { today: todayCount, total: orders.length, outstanding: outstandingCount };
      } catch {
        return { today: 1, total: MOCK_ORDERS.length, outstanding: MOCK_ORDERS.filter((o) => o.status === "outstanding").length };
      }
    },

    invalidateCache() {
      _realOrdersCache = null;
      _realOrdersFetchedAt = 0;
      invalidateMasterLookups();
    },
  },

  parties: {
    async getAll(): Promise<Party[]> {
      await delay(500);
      return [...MOCK_PARTIES];
    },

    async getById(id: string): Promise<Party> {
      await delay(300);
      const party = MOCK_PARTIES.find((p) => p.id === id);
      if (!party) throw new Error("Party not found");
      return { ...party };
    },

    async create(data: Omit<Party, "id" | "createdAt" | "balance">): Promise<Party> {
      await delay(800);
      const newParty: Party = {
        ...data,
        id: `p${Date.now()}`,
        balance: 0,
        createdAt: new Date().toISOString(),
      };
      MOCK_PARTIES.push(newParty);
      return newParty;
    },

    async getRemainingVisits(): Promise<Party[]> {
      await delay(400);
      return MOCK_PARTIES.filter((p) => p.balance > 0);
    },
  },

  receipts: {
    async getAll(): Promise<Receipt[]> {
      await delay(500);
      return [...MOCK_RECEIPTS];
    },

    async create(data: Omit<Receipt, "id" | "receiptNumber" | "createdAt">): Promise<Receipt> {
      await delay(800);
      const newReceipt: Receipt = {
        ...data,
        id: `r${Date.now()}`,
        receiptNumber: `RCP-2025-${String(MOCK_RECEIPTS.length + 1).padStart(3, "0")}`,
        createdAt: new Date().toISOString(),
      };
      MOCK_RECEIPTS.push(newReceipt);
      return newReceipt;
    },
  },

  deposits: {
    async getAll(): Promise<DepositEntry[]> {
      await delay(500);
      return [...MOCK_DEPOSITS];
    },

    async create(data: Omit<DepositEntry, "id" | "depositNumber" | "createdAt">): Promise<DepositEntry> {
      await delay(800);
      const newDeposit: DepositEntry = {
        ...data,
        id: `d${Date.now()}`,
        depositNumber: `DEP-2025-${String(MOCK_DEPOSITS.length + 1).padStart(3, "0")}`,
        createdAt: new Date().toISOString(),
      };
      MOCK_DEPOSITS.push(newDeposit);
      return newDeposit;
    },
  },

  ledger: {
    async getAll(): Promise<LedgerEntry[]> {
      await delay(500);
      return [...MOCK_LEDGER];
    },

    async getByParty(partyId: string): Promise<LedgerEntry[]> {
      await delay(400);
      return MOCK_LEDGER.filter((l) => l.partyId === partyId);
    },

    async getSummary(): Promise<{ totalDebit: number; totalCredit: number; netBalance: number }> {
      await delay(300);
      const totalDebit = MOCK_LEDGER.filter((l) => l.type === "debit").reduce((s, l) => s + l.amount, 0);
      const totalCredit = MOCK_LEDGER.filter((l) => l.type === "credit").reduce((s, l) => s + l.amount, 0);
      return { totalDebit, totalCredit, netBalance: totalDebit - totalCredit };
    },
  },

  attendance: {
    async submitAttendance(latitude: number, longitude: number, address: string): Promise<AttendanceRecord> {
      await delay(800);
      const now = new Date();
      const record: AttendanceRecord = {
        id: `a${Date.now()}`,
        date: now.toISOString().split("T")[0],
        checkInTime: now.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true }),
        latitude,
        longitude,
        address,
        status: "present",
      };
      MOCK_ATTENDANCE.unshift(record);
      return record;
    },

    async getHistory(): Promise<AttendanceRecord[]> {
      await delay(400);
      return [...MOCK_ATTENDANCE];
    },
  },

  database: {
    async sync(): Promise<{ success: boolean; message: string; syncedAt: string }> {
      await delay(2000);
      return { success: true, message: "Database synced successfully", syncedAt: new Date().toISOString() };
    },
  },
};

export const formatCurrency = (amount: number) => {
  return `Rs. ${Math.abs(amount).toLocaleString("en-PK")}`;
};

export const formatDate = (dateStr: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toISOString().split("T")[0];
};

export const formatDateTime = (dateStr: string) => {
  if (!dateStr) return "";
  return dateStr.replace("T", " ").substring(0, 19);
};
