# TCL Field Order App

## Overview
A complete React Native mobile application for TCL Pakistan field employees to manage orders, parties, payments, ledger, and remote attendance. Built with Expo + Express backend.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native
- **Backend**: Express.js on port 5000 (serves API + landing page)
- **Frontend Port**: 8081 (Expo dev server)
- **State Management**: React Context (Auth), React Query (server state), AsyncStorage
- **Real Orders API**: Fetches from `https://www.hisaab.org/tclorder_apis/order_web_api_z.php` via backend proxy

## App Structure

### Screens
- `app/login.tsx` - Login screen with username/password
- `app/(app)/index.tsx` - Home = Orders list (tabular TCL green design, NO dashboard)
- `app/(app)/orders/create.tsx` - Create new order with party & product picker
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
- `lib/mockApi.ts` - Mock API + real orders API with cache, proxy, and fallback
- `server/routes.ts` - Express proxy for TCL orders API (CORS bypass) + order detail
- `context/AuthContext.tsx` - Auth state management
- `components/OTPModal.tsx` - OTP verification popup
- `components/ui/StatusBadge.tsx` - Status badge with TCL-specific labels

## Demo Credentials
- Username: `ahmed` or `ali`
- Password: `password123`
- OTP: `1234`

## Real API Integration
- Orders: GET `/api/tcl/orders?employeeid=1013` → proxies to TCL API
- Order Detail/Items: GET `/api/tcl/order-detail?orderid=XXX` → tries multiple endpoints
- employeeId hardcoded as `"1013"` — to be replaced with logged-in user's ID
- Cache: 5 minutes; pull-to-refresh clears cache
- Fallback: mock data if API fails

## Order Status Mapping (from API fields)
- `booking_status = "1"` + no other flags → **Outstanding**
- `approveddate != null` → **Approved**
- `partiallysupplied = "1"` → **Partial Supply**
- `localworkingstarted = "1"` → **Processing**
- `status = "0"` or `booking_status = "0"` → **Cancelled**

## Order Fields Mapped
- `id` → order ID (shown as-is)
- `invdate` → date/time
- `partyname` → party name (fallback: "Party #partyid")
- `package_id` → packageId
- `deliverypoint` → deliveryPoint
- `delivery_party` → deliveryParty
- `orderuser` → orderUser (shown as "Order By")
- `remarks` → notes

## UI Design (TCL Green Style)
- Colors: TCL Green `#0A6B3C`, Light Green `#E6F4ED`
- Orders List: Tabular layout (ID | DATE | PARTY | STATUS)
- Order Detail: Two green header boxes, info rows, items table, financial summary
- Header: Dark green background with white text

## Navigation
- Stack navigation with custom slide-in drawer menu
- index screen: `headerShown: false` (custom TCL green header)
- orders/[id]: TCL green header (#0A6B3C)
- Drawer items: My Orders, Parties, Payments, Ledger, Attendance, Sync, Logout

## Dependencies
- expo, expo-router, expo-location (GPS)
- @expo-google-fonts/poppins
- expo-haptics, expo-linear-gradient
- @tanstack/react-query
- @react-native-async-storage/async-storage
