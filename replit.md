# TCL Field Order App

## Overview
A complete React Native mobile application for TCL Pakistan field employees to manage orders, parties, payments, ledger, and remote attendance. Built with Expo + Express backend.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native
- **Backend**: Express.js on port 5000 (serves API + landing page)
- **Frontend Port**: 8081 (Expo dev server)
- **State Management**: React Context (Auth), React Query (server state), AsyncStorage
- **Mock API**: All API calls use dummy data in `lib/mockApi.ts` - ready to swap with real endpoints

## App Structure

### Screens
- `app/login.tsx` - Login screen with username/password
- `app/(app)/index.tsx` - Home screen = Orders list with hero stats, search, filter chips (NO separate dashboard)
- `app/(app)/orders/create.tsx` - Create new order with party & product picker
- `app/(app)/orders/[id].tsx` - Order detail view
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
- `lib/mockApi.ts` - All mock API functions + dummy data (replace with real API)
- `context/AuthContext.tsx` - Auth state management
- `components/OTPModal.tsx` - OTP verification popup
- `components/ui/` - Reusable UI components (Card, FormInput, PrimaryButton, StatusBadge, SectionHeader)

## Demo Credentials
- Username: `ahmed` or `ali`
- Password: `password123`
- OTP: `1234`

## Navigation
- Stack navigation (no tabs) with custom slide-in drawer menu
- Drawer opens via hamburger menu icon in header
- No dashboard screen - home IS the orders list
- Drawer items:
  - My Orders → `/(app)/` (home)
  - Parties → `/(app)/parties/index`
  - Payments & Accounts → `/(app)/payments/index`
  - Ledger → `/(app)/ledger/index`
  - Remote Attendance → `/(app)/attendance`
  - Update Database (sync)
  - Logout

## Colors (constants/colors.ts)
- Primary: `#0A1628` (dark navy)
- Accent: `#10B981` (emerald green)
- Danger: `#EF4444`
- Warning: `#F59E0B`
- Info: `#3B82F6`

## Fonts
- Poppins (400, 500, 600, 700) via @expo-google-fonts/poppins

## Mock API Structure (lib/mockApi.ts)
When real API is ready, replace MockAPI methods with actual HTTP calls:
- `MockAPI.auth.login(username, password)` → POST /api/auth/login
- `MockAPI.orders.getAll()` → GET /api/orders
- `MockAPI.orders.create(data)` → POST /api/orders
- `MockAPI.parties.getAll()` → GET /api/parties
- `MockAPI.receipts.create(data)` → POST /api/receipts
- `MockAPI.ledger.getAll()` → GET /api/ledger
- `MockAPI.attendance.submitAttendance(lat, lng, address)` → POST /api/attendance

## Dependencies
- expo, expo-router, expo-location (GPS)
- @expo-google-fonts/poppins
- expo-haptics, expo-linear-gradient
- @tanstack/react-query
- @react-native-async-storage/async-storage
