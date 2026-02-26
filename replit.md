# TCL Field Order App

## Overview
A complete React Native mobile application for TCL Pakistan field employees to manage orders, parties, payments, ledger, and remote attendance. Built with Expo + Express backend.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native
- **Backend**: Express.js on port 5000 (serves API proxy + landing page)
- **Frontend Port**: 8081 (Expo dev server)
- **State Management**: React Context (Auth, MasterData), React Query (server state), AsyncStorage
- **Master Data**: 9 TCL APIs synced once per day, stored locally with chunked AsyncStorage
- **API Strategy**: Native (Expo Go) fetches directly from upstream APIs; Web preview uses backend proxy

## App Structure

### Screens
- `app/login.tsx` - Login screen with username/password
- `app/(app)/index.tsx` - Home screen with 4 card buttons (Orders, Party, Payment, Ledger)
- `app/(app)/orders/index.tsx` - Orders list (tabular TCL green design)
- `app/(app)/orders/create.tsx` - Create new order (real master data: stores, parties, packages, goods agency, items)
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
- `lib/masterDataApi.ts` - Master data sync (9 APIs), uses text() + JSON.parse() for large responses
- `lib/masterDataStorage.ts` - AsyncStorage with chunking for large datasets (500 items/chunk)
- `context/MasterDataContext.tsx` - Master data state, sync triggers, readiness tracking
- `components/SyncDialog.tsx` - 9-step sync progress dialog with visual indicators
- `lib/mockApi.ts` - Real orders API with party/package/store name resolution from master data, mock fallback
- `server/routes.ts` - Express proxy for TCL APIs (CORS bypass for web) + upload order POST proxy + order processing
- `context/AuthContext.tsx` - Auth state management
- `components/OTPModal.tsx` - OTP verification popup

### Order APIs (from Postman collection)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `order_web_api_z.php?get_my_orders=1&employeeid=X` | Orders list |
| GET | `order_web_api_z.php?get_order_items=1&orderid=X` | Order items/detail |
| POST | `taj_api.php?postOrderZ=1` | Upload/create order (formdata) |
| GET | `order_web_api_z.php?get_goodsagency=1` | Goods agency list |
| GET | `order_web_api_r1.php?team1fetchitemslistdata=1` | Order processing data |

### Master Data APIs (9 endpoints)
| Key | Source | Records | Size |
|-----|--------|---------|------|
| packageDetails | taj_api.php?getPackageDetails=1 | 3,040 | ~1.4MB |
| packageDetails2 | taj_api.php?getPackageDetails2=1 | 598 | ~720KB |
| packages | taj_api.php?getPackages=1 | 31 | ~35KB |
| stores | taj_api.php?getStore=1 | 17 | ~15KB |
| goodsAgency | order_web_api_z.php?get_goodsagency=1 | 307 | ~67KB |
| parties | taj_api.php?getParty=1 | 21,015 | ~6.9MB |
| items | taj_api.php?getItems=1 | 5,553 | ~1.6MB |
| storeReorder | taj_api.php?getitemstorereorder=1 | 58,248 | ~7.9MB |
| stockUpdate | taj_api.php?getstockupdate2=1 | 19,791 | ~1.4MB |

Large datasets (parties, storeReorder, items, packageDetails, stockUpdate) use chunked storage (500 items/chunk).

## Create Order Screen
- Loads all master data from local storage (stores, parties, packages, goods agency, items)
- Form: Store/Visit, Party (searchable), Package, Goods Agency, Remarks
- Items: Add from master data items list, quantity +/-, price auto-filled from package pricing
- Submit: POST to `taj_api.php?postOrderZ=1` with formdata (native direct, web via proxy)
- Party name resolution: Looks up party names from synced master data when API returns null

## Demo Credentials
- Username: `ahmed` or `ali`
- Password: `password123`
- OTP: `1234`

## Real API Integration
- Orders: GET `/api/tcl/orders?employeeid=1013` → proxies to TCL API
- Order Detail/Items: GET `/api/tcl/order-detail?orderid=XXX` → tries multiple endpoints
- Upload Order: POST `/api/tcl/upload-order` → proxies formdata to TCL API
- Order Processing: GET `/api/tcl/order-processing?userid=X&storeid=X` → order item picking data
- Master Data: 9 proxy endpoints for web, direct fetch for native
- Name Resolution: Party names, package names, store names all resolved from master data lookups (10-min TTL cache)
- employeeId hardcoded as `"1013"` — to be replaced with logged-in user's ID
- Cache: 5 minutes; pull-to-refresh clears cache
- Fallback: mock data if API fails

## UI Design
- Colors: Primary `#0A1628`, TCL Green `#0A6B3C`, Accent `#10B981`
- Home: 4 card buttons (2x2 grid) with TCL green borders and icons
- Orders List: Tabular layout (ID | DATE | PARTY | STATUS)
- Order Detail: Two green header boxes, info rows, items table, financial summary
- Create Order: Card-based form, searchable modals, items table, summary section
- Sync Dialog: Full-screen modal with 9-step progress, checkmarks, spinners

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
