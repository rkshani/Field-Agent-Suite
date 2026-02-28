# TCL Field Order App

## Overview
A complete React Native mobile application for TCL Pakistan field employees to manage orders, parties, payments, ledger, and remote attendance. Built with Expo + Express backend.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native
- **Backend**: Express.js on port 5000 (serves API proxy + landing page)
- **Frontend Port**: 8081 (Expo dev server)
- **State Management**: React Context (Auth, MasterData), React Query (server state), AsyncStorage
- **Master Data**: 9 TCL APIs synced once per day, stored locally with chunked AsyncStorage
- **API Strategy**: Native (Expo Go) fetches directly from upstream APIs; Web preview uses backend streaming proxy
- **Storage**: AsyncStorage (backed by native SQLite on mobile, handles 50MB+ easily)

## App Structure

### Screens
- `app/login.tsx` - Login screen with employee ID/password
- `app/(app)/index.tsx` - Home screen with 4 card buttons (Orders, Party, Payment, Ledger)
- `app/(app)/orders/index.tsx` - Orders list (tabular TCL green design)
- `app/(app)/orders/create.tsx` - Create new order (real master data with fallback API fetch)
- `app/(app)/orders/[id].tsx` - Order detail (TCL green style, items table, financial summary)
- `app/(app)/parties/index.tsx` - Parties list
- `app/(app)/parties/add.tsx` - Add new party form
- `app/(app)/parties/[id].tsx` - Party detail + bank accounts
- `app/(app)/payments/index.tsx` - Receipts & deposits tabs
- `app/(app)/payments/add-receipt.tsx` - Add receipt form
- `app/(app)/payments/deposit.tsx` - Deposit entry form
- `app/(app)/payments/visits.tsx` - Remaining visits tracker
- `app/(app)/ledger/index.tsx` - Mini & full ledger view
- `app/(app)/attendance.tsx` - GPS remote attendance

### Key Files
- `lib/masterDataApi.ts` - Master data sync (8 APIs) with retry logic, fallback fetch for Create Order. Parties use new test API (employee-specific, 47 for 1013). storeReorder removed, stockUpdate kept.
- `lib/masterDataStorage.ts` - Platform-aware storage: IndexedDB (via idb-keyval) on web, AsyncStorage on native. Chunking for large datasets (500 items/chunk). Clears old data before saving new data.
- `context/MasterDataContext.tsx` - Master data state, sync triggers, readiness tracking, sync error tracking, dynamic employee ID from AuthContext
- `components/SyncDialog.tsx` - 8-step sync progress dialog with visual indicators
- `lib/mockApi.ts` - Real orders API with party/package/store name resolution from master data
- `server/routes.ts` - Express streaming proxy for TCL APIs (all endpoints use streaming to prevent OOM)
- `context/AuthContext.tsx` - Auth state management

### Sync Flow
1. On login, MasterDataContext checks if sync is needed (once per day)
2. If needed, SyncDialog appears blocking UI while 9 APIs are fetched sequentially
3. Each API fetch has retry logic (retry once after 2s delay on failure)
4. Data saved to AsyncStorage with chunking for large datasets
5. Sync errors tracked and shown as alert on home screen
6. Cards visually disabled during sync (opacity, "Syncing..." label)

### Create Order Data Flow
1. First tries to load from AsyncStorage (fast, cached from sync)
2. If storage is empty, falls back to direct API fetch (fetchDirectForCreateOrder)
3. Fallback data is saved to AsyncStorage for future use
4. Uses actual logged-in user's ID (from AuthContext)

### Order APIs (from Postman collection)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `order_web_api_z.php?get_my_orders=1&employeeid=X` | Orders list |
| GET | `order_web_api_z.php?get_order_items=1&orderid=X` | Order items/detail |
| POST | `taj_api.php?postOrderZ=1` | Upload/create order (formdata) |
| GET | `order_web_api_z.php?get_goodsagency=1` | Goods agency list |
| GET | `order_web_api_r1.php?team1fetchitemslistdata=1` | Order processing data |

### Master Data APIs (8 endpoints)
| Key | Source | Records | Size |
|-----|--------|---------|------|
| packageDetails | taj_api.php?getPackageDetails=1 | 3,040 | ~1.4MB |
| packageDetails2 | taj_api.php?getPackageDetails2=1 | 598 | ~720KB |
| packages | taj_api.php?getPackages=1 | 31 | ~35KB |
| stores | taj_api.php?getStore=1 | 17 | ~15KB |
| goodsAgency | order_web_api_z.php?get_goodsagency=1 | 307 | ~67KB |
| parties | tclorder_apis_new_test/taj_api.php?getParty=1 | 47 (employee-specific) | ~20KB |
| items | taj_api.php?getItems=1 | 5,553 | ~1.6MB |
| stockUpdate | taj_api.php?getstockupdate2=1 | 19,791 | ~1.4MB |

### Visit API
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `taj_api.php?getVisits=1&userid=X` | Get active visit ID for employee |
| GET | `taj_api.php?get_visited_parties=1&user_id=X&visitid=Y&routeid=Z` | Get visited parties progress |

Large datasets use chunked storage (500 items/chunk).

## Demo Credentials
- Employee ID: `1013`, Password: `1013`
- Also: Username `ahmed` or `ali`, Password: `password123`
- OTP: `1234`

## Real API Integration
- Orders: GET `/api/tcl/orders?employeeid=X` → streaming proxy to TCL API
- Order Detail/Items: GET `/api/tcl/order-detail?orderid=XXX` → tries multiple endpoints
- Upload Order: POST `/api/tcl/upload-order` → proxies formdata to TCL API
- Order Processing: GET `/api/tcl/order-processing?userid=X&storeid=X`
- Visit: GET `/api/tcl/visits?userid=X` → streaming proxy to get visit ID
- Master Data: 8 streaming proxy endpoints for web, direct fetch for native (storeReorder removed, stockUpdate kept)
- All proxy endpoints use streaming (response.body.getReader()) to prevent OOM with 128MB memory limit
- Name Resolution: Party, package, store names resolved from master data lookups (10-min TTL cache)
- Cache: 5 minutes; pull-to-refresh clears cache
- Fallback: mock data if API fails

## UI Design
- Colors: Primary `#0A1628`, TCL Green `#0A6B3C`, Accent `#10B981`
- Home: 4 card buttons (2x2 grid) with TCL green borders and icons
- Cards show disabled state during sync (opacity 0.5, "Syncing..." label)
- Sync errors shown as Alert after sync completes
- Orders List: Tabular layout (ID | DATE | PARTY | STATUS)
- Order Detail: Two green header boxes, info rows, items table, financial summary
- Create Order: Visit button + read-only ID, Party, Goods Agency, Delivery Address, Package, Item search with QTY input, items table (ITEM NAME/PRICE read-only/QTY editable/%age/TOTAL), summary (Gross/Discount/Net), Employee ID, Remarks, Delivery store, RESET/FINALIZE
- Sync Dialog: Full-screen modal with 8-step progress, checkmarks, spinners

## Navigation
- Stack navigation with custom slide-in drawer menu
- Home screen: `headerShown: false` (custom TCL green header)
- Drawer items: My Orders, Parties, Payments, Ledger, Attendance, Update Database, Logout

## Dependencies
- expo, expo-router, expo-location (GPS)
- @expo-google-fonts/poppins
- expo-haptics, expo-linear-gradient
- @tanstack/react-query
- @react-native-async-storage/async-storage
