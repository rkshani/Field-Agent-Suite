import { Crypto } from "expo-crypto";
import { Platform } from "react-native";
import { getApiUrl } from "./query-client";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface RawOrder {
  id: string;
  orderby: string;
  invdate: string;
  partyid: string;
  localinvno: string;
  remarks: string;
  status: string;
  booking_status: string;
  deliverypoint: string;
  localworkingstarted: string;
  partiallysupplied: string;
  approveddate: string | null;
  partyname: string | null;
  employeeid: string;
}

function mapRawStatus(raw: RawOrder): OrderStatus {
  if (raw.approveddate && raw.approveddate !== "null" && raw.approveddate !== "") return "delivered";
  if (raw.partiallysupplied === "1") return "dispatched";
  if (raw.localworkingstarted === "1") return "processing";
  if (raw.status === "0") return "cancelled";
  return "pending";
}

function mapRawOrder(raw: RawOrder): Order {
  const year = raw.invdate ? raw.invdate.substring(0, 4) : "2025";
  return {
    id: raw.id,
    orderNumber: `BK-${year}-${raw.localinvno.padStart ? raw.localinvno.padStart(4, "0") : raw.localinvno}`,
    partyId: raw.partyid,
    partyName: raw.partyname && raw.partyname.trim() ? raw.partyname : `Party #${raw.partyid}`,
    status: mapRawStatus(raw),
    items: [],
    subtotal: 0,
    discount: 0,
    tax: 0,
    total: 0,
    notes: raw.remarks || undefined,
    deliveryPoint: raw.deliverypoint || undefined,
    createdAt: raw.invdate || new Date().toISOString(),
    updatedAt: raw.invdate || new Date().toISOString(),
  } as Order;
}

let _realOrdersCache: Order[] | null = null;
let _realOrdersFetchedAt = 0;
const CACHE_TTL = 5 * 60 * 1000;

async function fetchRealOrders(employeeId: string): Promise<Order[]> {
  const now = Date.now();
  if (_realOrdersCache && now - _realOrdersFetchedAt < CACHE_TTL) {
    return _realOrdersCache;
  }

  let url: string;
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const currentOrigin = window.location.origin;
    const apiOrigin = currentOrigin.includes(":8081")
      ? currentOrigin.replace(":8081", ":5000")
      : currentOrigin;
    url = `${apiOrigin}/api/tcl/orders?employeeid=${employeeId}`;
  } else {
    const baseUrl = getApiUrl();
    url = `${baseUrl}api/tcl/orders?employeeid=${employeeId}`;
  }

  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const raw: RawOrder[] = await res.json();
  const orders = raw.map(mapRawOrder);
  _realOrdersCache = orders;
  _realOrdersFetchedAt = now;
  return orders;
}

export type OrderStatus = "pending" | "processing" | "dispatched" | "delivered" | "cancelled";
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
  discount: number;
  total: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  partyId: string;
  partyName: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  notes?: string;
  deliveryPoint?: string;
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
    username: "ahmed",
    name: "Ahmed Khan",
    role: "field_employee",
    area: "Lahore Zone A",
    phone: "03001234567",
  },
  {
    id: "u2",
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
      {
        id: "ba3",
        bankName: "Meezan Bank",
        accountTitle: "Mega Mart Pvt Ltd",
        accountNumber: "1111222233334444",
      },
    ],
    createdAt: "2025-02-01T10:00:00Z",
  },
  {
    id: "p4",
    name: "City Wholesale",
    phone: "03001234568",
    address: "Warehouse 8, Kot Lakhpat",
    city: "Lahore",
    area: "Kot Lakhpat",
    balance: 0,
    creditLimit: 150000,
    bankAccounts: [],
    createdAt: "2025-02-10T10:00:00Z",
  },
  {
    id: "p5",
    name: "Rehman Brothers",
    phone: "03131234567",
    address: "Shop 3, Model Town",
    city: "Lahore",
    area: "Model Town",
    balance: 22000,
    creditLimit: 75000,
    bankAccounts: [
      {
        id: "ba4",
        bankName: "UBL",
        accountTitle: "Rehman Brothers",
        accountNumber: "0987654321",
      },
    ],
    createdAt: "2025-02-15T10:00:00Z",
  },
];

const MOCK_ORDERS: Order[] = [
  {
    id: "o1",
    orderNumber: "ORD-2025-001",
    partyId: "p1",
    partyName: "Star Traders",
    status: "delivered",
    items: [
      { id: "oi1", productId: "pr1", productName: "TCL LED 32\"", sku: "TCL-LED-32", quantity: 2, unitPrice: 35000, discount: 2000, total: 68000 },
      { id: "oi2", productId: "pr2", productName: "TCL AC 1.5 Ton", sku: "TCL-AC-1.5", quantity: 1, unitPrice: 85000, discount: 5000, total: 80000 },
    ],
    subtotal: 148000,
    discount: 7000,
    tax: 0,
    total: 141000,
    notes: "Urgent delivery required",
    createdAt: "2025-02-20T09:00:00Z",
    updatedAt: "2025-02-22T14:00:00Z",
  },
  {
    id: "o2",
    orderNumber: "ORD-2025-002",
    partyId: "p2",
    partyName: "Khan General Store",
    status: "processing",
    items: [
      { id: "oi3", productId: "pr3", productName: "TCL LED 43\"", sku: "TCL-LED-43", quantity: 1, unitPrice: 55000, discount: 3000, total: 52000 },
    ],
    subtotal: 55000,
    discount: 3000,
    tax: 0,
    total: 52000,
    createdAt: "2025-02-23T11:00:00Z",
    updatedAt: "2025-02-23T11:00:00Z",
  },
  {
    id: "o3",
    orderNumber: "ORD-2025-003",
    partyId: "p3",
    partyName: "Mega Mart",
    status: "pending",
    items: [
      { id: "oi4", productId: "pr4", productName: "TCL Smart TV 55\"", sku: "TCL-TV-55", quantity: 3, unitPrice: 95000, discount: 0, total: 285000 },
      { id: "oi5", productId: "pr5", productName: "TCL Washing Machine", sku: "TCL-WM-7KG", quantity: 2, unitPrice: 65000, discount: 5000, total: 125000 },
    ],
    subtotal: 410000,
    discount: 5000,
    tax: 0,
    total: 405000,
    createdAt: "2025-02-24T10:00:00Z",
    updatedAt: "2025-02-24T10:00:00Z",
  },
  {
    id: "o4",
    orderNumber: "ORD-2025-004",
    partyId: "p4",
    partyName: "City Wholesale",
    status: "dispatched",
    items: [
      { id: "oi6", productId: "pr1", productName: "TCL LED 32\"", sku: "TCL-LED-32", quantity: 5, unitPrice: 35000, discount: 10000, total: 165000 },
    ],
    subtotal: 175000,
    discount: 10000,
    tax: 0,
    total: 165000,
    createdAt: "2025-02-21T08:00:00Z",
    updatedAt: "2025-02-23T16:00:00Z",
  },
  {
    id: "o5",
    orderNumber: "ORD-2025-005",
    partyId: "p5",
    partyName: "Rehman Brothers",
    status: "cancelled",
    items: [
      { id: "oi7", productId: "pr2", productName: "TCL AC 1.5 Ton", sku: "TCL-AC-1.5", quantity: 1, unitPrice: 85000, discount: 0, total: 85000 },
    ],
    subtotal: 85000,
    discount: 0,
    tax: 0,
    total: 85000,
    notes: "Customer changed mind",
    createdAt: "2025-02-18T15:00:00Z",
    updatedAt: "2025-02-19T09:00:00Z",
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
    notes: "Partial payment for ORD-2025-001",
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
  {
    id: "r3",
    receiptNumber: "RCP-2025-003",
    partyId: "p2",
    partyName: "Khan General Store",
    amount: 12500,
    paymentMode: "cash",
    createdAt: "2025-02-24T16:00:00Z",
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
  {
    id: "d2",
    depositNumber: "DEP-2025-002",
    bankName: "MCB",
    amount: 112500,
    reference: "MCB-DEP-9012",
    depositDate: "2025-02-23",
    createdAt: "2025-02-23T18:00:00Z",
  },
];

const MOCK_LEDGER: LedgerEntry[] = [
  { id: "l1", date: "2025-02-20", description: "Order ORD-2025-001", type: "debit", amount: 141000, balance: 141000, reference: "ORD-2025-001", partyId: "p1", partyName: "Star Traders" },
  { id: "l2", date: "2025-02-22", description: "Receipt RCP-2025-001", type: "credit", amount: 45000, balance: 96000, reference: "RCP-2025-001", partyId: "p1", partyName: "Star Traders" },
  { id: "l3", date: "2025-02-23", description: "Order ORD-2025-002", type: "debit", amount: 52000, balance: 52000, reference: "ORD-2025-002", partyId: "p2", partyName: "Khan General Store" },
  { id: "l4", date: "2025-02-24", description: "Receipt RCP-2025-003", type: "credit", amount: 12500, balance: 39500, reference: "RCP-2025-003", partyId: "p2", partyName: "Khan General Store" },
  { id: "l5", date: "2025-02-24", description: "Order ORD-2025-003", type: "debit", amount: 405000, balance: 405000, reference: "ORD-2025-003", partyId: "p3", partyName: "Mega Mart" },
  { id: "l6", date: "2025-02-23", description: "Receipt RCP-2025-002", type: "credit", amount: 100000, balance: 305000, reference: "RCP-2025-002", partyId: "p3", partyName: "Mega Mart" },
];

const MOCK_ATTENDANCE: AttendanceRecord[] = [
  { id: "a1", date: "2025-02-24", checkInTime: "09:05 AM", latitude: 31.5204, longitude: 74.3587, address: "Gulberg III, Lahore", status: "present" },
  { id: "a2", date: "2025-02-23", checkInTime: "08:55 AM", latitude: 31.5204, longitude: 74.3587, address: "Gulberg III, Lahore", status: "present" },
  { id: "a3", date: "2025-02-22", checkInTime: "09:10 AM", latitude: 31.5204, longitude: 74.3587, address: "DHA Phase 5, Lahore", status: "present" },
];

const MOCK_PRODUCTS = [
  { id: "pr1", name: "TCL LED 32\"", sku: "TCL-LED-32", price: 35000, category: "Television" },
  { id: "pr2", name: "TCL AC 1.5 Ton", sku: "TCL-AC-1.5", price: 85000, category: "Air Conditioner" },
  { id: "pr3", name: "TCL LED 43\"", sku: "TCL-LED-43", price: 55000, category: "Television" },
  { id: "pr4", name: "TCL Smart TV 55\"", sku: "TCL-TV-55", price: 95000, category: "Television" },
  { id: "pr5", name: "TCL Washing Machine", sku: "TCL-WM-7KG", price: 65000, category: "Appliance" },
  { id: "pr6", name: "TCL Refrigerator", sku: "TCL-RF-14CF", price: 75000, category: "Appliance" },
  { id: "pr7", name: "TCL LED 65\"", sku: "TCL-TV-65", price: 145000, category: "Television" },
  { id: "pr8", name: "TCL AC 2 Ton", sku: "TCL-AC-2", price: 110000, category: "Air Conditioner" },
];

export const MockAPI = {
  auth: {
    async login(username: string, password: string): Promise<{ user: User; token: string }> {
      await delay(800);
      const user = MOCK_USERS.find((u) => u.username === username);
      if (!user || password !== "password123") {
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
        return { ...order };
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
        orderNumber: `ORD-2025-${String(MOCK_ORDERS.length + 1).padStart(3, "0")}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      MOCK_ORDERS.push(newOrder);
      _realOrdersCache = null;
      return newOrder;
    },

    async update(id: string, data: Partial<Order>): Promise<Order> {
      await delay(600);
      const idx = MOCK_ORDERS.findIndex((o) => o.id === id);
      if (idx === -1) throw new Error("Order not found");
      MOCK_ORDERS[idx] = { ...MOCK_ORDERS[idx], ...data, updatedAt: new Date().toISOString() };
      _realOrdersCache = null;
      return MOCK_ORDERS[idx];
    },

    async getCount(employeeId = "1013"): Promise<{ today: number; total: number; pending: number }> {
      try {
        const orders = await fetchRealOrders(employeeId);
        const today = new Date().toISOString().split("T")[0];
        const todayCount = orders.filter((o) => o.createdAt.startsWith(today)).length;
        const pendingCount = orders.filter((o) => o.status === "pending").length;
        return { today: todayCount, total: orders.length, pending: pendingCount };
      } catch {
        return { today: 3, total: MOCK_ORDERS.length, pending: MOCK_ORDERS.filter((o) => o.status === "pending").length };
      }
    },

    invalidateCache() {
      _realOrdersCache = null;
      _realOrdersFetchedAt = 0;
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

  products: {
    async getAll() {
      await delay(300);
      return [...MOCK_PRODUCTS];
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
  return new Date(dateStr).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
};
