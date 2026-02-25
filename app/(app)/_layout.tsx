import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
  Dimensions,
} from "react-native";
import { Stack, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { OTPModal } from "@/components/OTPModal";

const { width } = Dimensions.get("window");
const DRAWER_WIDTH = width * 0.78;

export default function AppLayout() {
  const { user, logout, showOTP } = useAuth();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerAnim = React.useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayAnim = React.useRef(new Animated.Value(0)).current;

  const openDrawer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDrawerOpen(true);
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 180 }),
      Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: -DRAWER_WIDTH, useNativeDriver: true, damping: 20, stiffness: 180 }),
      Animated.timing(overlayAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setDrawerOpen(false));
  };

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

  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.primary },
          headerTintColor: Colors.white,
          headerTitleStyle: { fontFamily: "Poppins_600SemiBold", fontSize: 17 },
          headerLeft: () => (
            <Pressable onPress={openDrawer} style={{ marginLeft: Platform.OS === "web" ? 12 : 0 }}>
              <Feather name="menu" size={24} color={Colors.white} />
            </Pressable>
          ),
        }}
      >
        <Stack.Screen name="index" options={{ title: "Dashboard" }} />
        <Stack.Screen name="orders/index" options={{ title: "My Orders" }} />
        <Stack.Screen name="orders/create" options={{ title: "Create Order", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
        <Stack.Screen name="orders/[id]" options={{ title: "Order Details", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
        <Stack.Screen name="parties/index" options={{ title: "Parties" }} />
        <Stack.Screen name="parties/add" options={{ title: "Add Party", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
        <Stack.Screen name="parties/[id]" options={{ title: "Party Details", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
        <Stack.Screen name="payments/index" options={{ title: "Payments & Accounts" }} />
        <Stack.Screen name="payments/add-receipt" options={{ title: "Add Receipt", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
        <Stack.Screen name="payments/deposit" options={{ title: "Deposit Entry", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
        <Stack.Screen name="payments/visits" options={{ title: "Remaining Visits", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
        <Stack.Screen name="ledger/index" options={{ title: "Ledger" }} />
        <Stack.Screen name="attendance" options={{ title: "Remote Attendance", headerLeft: () => <Pressable onPress={() => router.back()}><Feather name="arrow-left" size={24} color={Colors.white} /></Pressable> }} />
      </Stack>

      {drawerOpen && (
        <Animated.View style={[styles.overlay, { opacity: overlayAnim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
        </Animated.View>
      )}

      <Animated.View
        style={[
          styles.drawer,
          { width: DRAWER_WIDTH, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 },
          { transform: [{ translateX: drawerAnim }] },
        ]}
        pointerEvents={drawerOpen ? "auto" : "none"}
      >
        <View style={styles.drawerHeader}>
          <View style={styles.drawerAvatar}>
            <Text style={styles.drawerAvatarText}>{user?.name?.[0] ?? "U"}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.drawerName}>{user?.name}</Text>
            <Text style={styles.drawerArea}>{user?.area}</Text>
          </View>
          <Pressable onPress={closeDrawer}>
            <Feather name="x" size={22} color={Colors.gray400} />
          </Pressable>
        </View>

        <View style={styles.drawerDivider} />

        <View style={styles.drawerNav}>
          <DrawerItem icon="home" label="Dashboard" onPress={() => navigateTo("/(app)")} />
          <DrawerItem icon="shopping-bag" label="Orders" onPress={() => navigateTo("/(app)/orders/index")} />
          <DrawerItem icon="users" label="Parties" onPress={() => navigateTo("/(app)/parties/index")} />
          <DrawerItem icon="credit-card" label="Payments & Accounts" onPress={() => navigateTo("/(app)/payments/index")} />
          <DrawerItem icon="book" label="Ledger" onPress={() => navigateTo("/(app)/ledger/index")} />
        </View>

        <View style={styles.drawerDivider} />

        <View style={styles.drawerNav}>
          <DrawerItem icon="map-pin" label="Remote Attendance" onPress={() => navigateTo("/(app)/attendance")} accent />
          <DrawerItem icon="refresh-cw" label="Update Database" onPress={() => navigateTo("/(app)/attendance")} />
        </View>

        <View style={{ flex: 1 }} />

        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Feather name="log-out" size={18} color={Colors.danger} />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </Animated.View>

      {showOTP && <OTPModal />}
    </View>
  );
}

function DrawerItem({ icon, label, onPress, accent }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; accent?: boolean }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.drawerItem, pressed && { backgroundColor: Colors.gray50 }]}
      onPress={onPress}
    >
      <View style={[styles.drawerItemIcon, accent && { backgroundColor: Colors.accentLight }]}>
        <Feather name={icon} size={18} color={accent ? Colors.accent : Colors.gray600} />
      </View>
      <Text style={[styles.drawerItemLabel, accent && { color: Colors.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 10,
  },
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: Colors.white,
    zIndex: 20,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  drawerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerAvatarText: {
    color: Colors.white,
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
  },
  drawerName: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.gray900,
    fontFamily: "Poppins_700Bold",
  },
  drawerArea: {
    fontSize: 12,
    color: Colors.gray400,
    fontFamily: "Poppins_400Regular",
  },
  drawerDivider: {
    height: 1,
    backgroundColor: Colors.gray100,
    marginHorizontal: 20,
    marginVertical: 8,
  },
  drawerNav: { paddingHorizontal: 12, gap: 2 },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  drawerItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: Colors.gray100,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerItemLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.gray700,
    fontFamily: "Poppins_500Medium",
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
