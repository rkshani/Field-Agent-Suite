import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
  Dimensions,
  Alert,
} from "react-native";
import { Stack, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useMasterData } from "@/context/MasterDataContext";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { OTPModal } from "@/components/OTPModal";

const { width } = Dimensions.get("window");
const DRAWER_WIDTH = Math.min(width * 0.80, 320);

export const DrawerContext = React.createContext({ openDrawer: () => {} });

export default function AppLayout() {
  const { user, logout, showOTP } = useAuth();
  const { syncAll, isSyncing: syncing } = useMasterData();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerAnim = React.useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayAnim = React.useRef(new Animated.Value(0)).current;

  const openDrawer = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDrawerOpen(true);
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: 0, useNativeDriver: false, damping: 20, stiffness: 180 }),
      Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: false }),
    ]).start();
  }, []);

  const closeDrawer = useCallback(() => {
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: -DRAWER_WIDTH, useNativeDriver: false, damping: 20, stiffness: 180 }),
      Animated.timing(overlayAnim, { toValue: 0, duration: 200, useNativeDriver: false }),
    ]).start(() => setDrawerOpen(false));
  }, []);

  const navigateTo = (route: string) => {
    closeDrawer();
    setTimeout(() => router.push(route as any), 200);
  };

  const handleLogout = async () => {
    closeDrawer();
    setTimeout(async () => {
      await logout();
      router.replace("/login");
    }, 200);
  };

  const handleSync = async () => {
    closeDrawer();
    try {
      await syncAll();
      Alert.alert("Sync Complete", "All data has been updated successfully.");
    } catch {
      Alert.alert("Error", "Sync failed. Please try again.");
    }
  };

  const MenuBtn = () => (
    <Pressable
      onPress={openDrawer}
      style={{ marginLeft: Platform.OS === "ios" ? 0 : 4, padding: 4 }}
      hitSlop={8}
    >
      <Feather name="menu" size={24} color={Colors.white} />
    </Pressable>
  );

  const BackBtn = () => (
    <Pressable
      onPress={() => router.back()}
      style={{ marginLeft: Platform.OS === "ios" ? 0 : 4, padding: 4 }}
      hitSlop={8}
    >
      <Feather name="arrow-left" size={24} color={Colors.white} />
    </Pressable>
  );

  return (
    <DrawerContext.Provider value={{ openDrawer }}>
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: Colors.white,
            headerTitleStyle: { fontFamily: "Poppins_600SemiBold", fontSize: 17 },
            headerShadowVisible: false,
            headerLeft: () => <MenuBtn />,
          }}
        >
          <Stack.Screen
            name="index"
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="orders/index"
            options={{ title: "My Orders" }}
          />
          <Stack.Screen
            name="orders/create"
            options={{ title: "New Order", headerLeft: () => <BackBtn /> }}
          />

          <Stack.Screen
            name="orders/[id]"
            options={{
              title: "Order Details",
              headerLeft: () => <BackBtn />,
              headerStyle: { backgroundColor: "#0A6B3C" },
            }}
          />
          <Stack.Screen
            name="parties/index"
            options={{ title: "Parties" }}
          />
          <Stack.Screen
            name="parties/add"
            options={{ title: "Add Party", headerLeft: () => <BackBtn /> }}
          />
          <Stack.Screen
            name="parties/[id]"
            options={{ title: "Party Details", headerLeft: () => <BackBtn /> }}
          />
          <Stack.Screen
            name="payments/index"
            options={{ title: "Payments & Accounts" }}
          />
          <Stack.Screen
            name="payments/add-receipt"
            options={{ title: "Add Receipt", headerLeft: () => <BackBtn /> }}
          />
          <Stack.Screen
            name="payments/deposit"
            options={{ title: "Deposit Entry", headerLeft: () => <BackBtn /> }}
          />
          <Stack.Screen
            name="payments/visits"
            options={{ title: "Remaining Visits", headerLeft: () => <BackBtn /> }}
          />
          <Stack.Screen
            name="ledger/index"
            options={{ title: "Ledger" }}
          />
          <Stack.Screen
            name="attendance"
            options={{ title: "Remote Attendance", headerLeft: () => <BackBtn /> }}
          />
        </Stack>

        {drawerOpen && (
          <Animated.View
            style={[StyleSheet.absoluteFillObject, { backgroundColor: "rgba(0,0,0,0.5)", zIndex: 10, opacity: overlayAnim }]}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
          </Animated.View>
        )}

        <Animated.View
          style={[
            styles.drawer,
            {
              width: DRAWER_WIDTH,
              paddingTop: insets.top + 10,
              paddingBottom: insets.bottom + 10,
              left: drawerAnim,
              pointerEvents: drawerOpen ? "box-none" : "none",
            } as any,
          ]}
        >
          <View style={styles.drawerHeader}>
            <View style={styles.drawerAvatar}>
              <Text style={styles.drawerAvatarText}>{user?.name?.[0] ?? "U"}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.drawerName} numberOfLines={1}>{user?.name}</Text>
              <Text style={styles.drawerRole}>Field Employee</Text>
              <Text style={styles.drawerArea} numberOfLines={1}>{user?.area}</Text>
            </View>
            <Pressable onPress={closeDrawer} hitSlop={8}>
              <Feather name="x" size={22} color={Colors.gray400} />
            </Pressable>
          </View>

          <View style={styles.drawerDivider} />

          <View style={styles.drawerNav}>
            <DrawerItem icon="file-text" label="My Orders" onPress={() => navigateTo("/(app)/orders/")} />
            <DrawerItem icon="users" label="Parties" onPress={() => navigateTo("/(app)/parties/index")} />
            <DrawerItem icon="credit-card" label="Payments & Accounts" onPress={() => navigateTo("/(app)/payments/index")} />
            <DrawerItem icon="book-open" label="Ledger" onPress={() => navigateTo("/(app)/ledger/index")} />
          </View>

          <View style={styles.drawerDivider} />

          <View style={styles.drawerNav}>
            <DrawerItem icon="map-pin" label="Remote Attendance" onPress={() => navigateTo("/(app)/attendance")} accent />
            <DrawerItem
              icon="refresh-cw"
              label={syncing ? "Syncing..." : "Update Database"}
              onPress={handleSync}
            />
          </View>

          <View style={{ flex: 1 }} />

          <Pressable style={styles.logoutBtn} onPress={handleLogout}>
            <Feather name="log-out" size={18} color={Colors.danger} />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </Animated.View>

        {showOTP && <OTPModal />}
      </View>
    </DrawerContext.Provider>
  );
}

function DrawerItem({
  icon,
  label,
  onPress,
  accent,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  accent?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.drawerItem, pressed && { backgroundColor: Colors.gray50 }]}
      onPress={onPress}
    >
      <View style={[styles.drawerItemIcon, accent && { backgroundColor: Colors.accentLight }]}>
        <Feather name={icon} size={18} color={accent ? Colors.accent : Colors.gray600} />
      </View>
      <Text style={[styles.drawerItemLabel, accent && { color: Colors.accent }]}>{label}</Text>
      <Feather name="chevron-right" size={15} color={Colors.gray300} style={{ marginLeft: "auto" }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: Colors.white,
    zIndex: 20,
    shadowColor: "#000",
    shadowOffset: { width: 6, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 20,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 18,
  },
  drawerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerAvatarText: {
    color: Colors.white,
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
  },
  drawerName: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.gray900,
    fontFamily: "Poppins_700Bold",
  },
  drawerRole: {
    fontSize: 11,
    color: Colors.accent,
    fontFamily: "Poppins_500Medium",
    marginTop: 1,
  },
  drawerArea: {
    fontSize: 12,
    color: Colors.gray400,
    fontFamily: "Poppins_400Regular",
    marginTop: 1,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: Colors.gray100,
    marginHorizontal: 20,
    marginVertical: 8,
  },
  drawerNav: { paddingHorizontal: 12, gap: 2, marginVertical: 4 },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  drawerItemIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.gray100,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerItemLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.gray700,
    fontFamily: "Poppins_500Medium",
    flex: 1,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginTop: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#FEE2E2",
  },
  logoutText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.danger,
    fontFamily: "Poppins_600SemiBold",
  },
});
