import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/context/AuthContext";
import { MockAPI, Order, formatCurrency } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import Colors from "@/constants/colors";

interface CounterData {
  today: number;
  total: number;
  pending: number;
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [counts, setCounts] = useState<CounterData>({ today: 0, total: 0, pending: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [c, orders] = await Promise.all([
        MockAPI.orders.getCount(),
        MockAPI.orders.getAll(),
      ]);
      setCounts(c);
      setRecentOrders(orders.slice(0, 3));
    } catch (_) {}
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const quickActions = [
    { icon: "plus-circle" as const, label: "New Order", color: Colors.accent, route: "/(app)/orders/create" },
    { icon: "users" as const, label: "Parties", color: Colors.info, route: "/(app)/parties/index" },
    { icon: "credit-card" as const, label: "Receipt", color: Colors.warning, route: "/(app)/payments/add-receipt" },
    { icon: "book" as const, label: "Ledger", color: Colors.purple, route: "/(app)/ledger/index" },
    { icon: "map-pin" as const, label: "Attendance", color: "#EF4444", route: "/(app)/attendance" },
    { icon: "bar-chart-2" as const, label: "Deposits", color: "#06B6D4", route: "/(app)/payments/deposit" },
  ];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{ paddingBottom: bottomInset + 20 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
    >
      <LinearGradient colors={[Colors.primary, "#0D2045"]} style={[styles.hero, { paddingTop: 20 }]}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.greeting}>Good morning,</Text>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userArea}>{user?.area}</Text>
          </View>
          <View style={styles.dateBox}>
            <Text style={styles.dateDay}>
              {new Date().toLocaleDateString("en-PK", { day: "numeric" })}
            </Text>
            <Text style={styles.dateMonth}>
              {new Date().toLocaleDateString("en-PK", { month: "short" })}
            </Text>
          </View>
        </View>

        <View style={styles.countersRow}>
          <CounterBox label="Today" value={counts.today} color={Colors.accent} />
          <CounterBox label="Total Orders" value={counts.total} color={Colors.info} />
          <CounterBox label="Pending" value={counts.pending} color={Colors.warning} />
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((action) => (
            <Pressable
              key={action.label}
              style={({ pressed }) => [styles.actionCard, { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
              onPress={() => router.push(action.route as any)}
            >
              <View style={[styles.actionIcon, { backgroundColor: `${action.color}18` }]}>
                <Feather name={action.icon} size={22} color={action.color} />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          <Pressable onPress={() => router.push("/(app)/orders/index" as any)}>
            <Text style={styles.seeAll}>See All</Text>
          </Pressable>
        </View>

        {recentOrders.map((order) => (
          <Pressable
            key={order.id}
            style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
            onPress={() => router.push({ pathname: "/(app)/orders/[id]", params: { id: order.id } })}
          >
            <Card style={styles.orderCard}>
              <View style={styles.orderTop}>
                <View>
                  <Text style={styles.orderNum}>{order.orderNumber}</Text>
                  <Text style={styles.orderParty}>{order.partyName}</Text>
                </View>
                <StatusBadge status={order.status} size="sm" />
              </View>
              <View style={styles.orderBottom}>
                <Text style={styles.orderDate}>
                  {new Date(order.createdAt).toLocaleDateString("en-PK", { day: "2-digit", month: "short" })}
                </Text>
                <Text style={styles.orderAmount}>{formatCurrency(order.total)}</Text>
              </View>
            </Card>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

function CounterBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.counterBox}>
      <Text style={[styles.counterVal, { color }]}>{value}</Text>
      <Text style={styles.counterLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  hero: { padding: 20, paddingBottom: 30 },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  greeting: { color: "rgba(255,255,255,0.6)", fontSize: 14, fontFamily: "Poppins_400Regular" },
  userName: { color: Colors.white, fontSize: 22, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  userArea: { color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "Poppins_400Regular" },
  dateBox: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 12, padding: 10, minWidth: 52 },
  dateDay: { color: Colors.white, fontSize: 22, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  dateMonth: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Poppins_400Regular" },
  countersRow: { flexDirection: "row", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 16, padding: 16, gap: 0 },
  counterBox: { flex: 1, alignItems: "center" },
  counterVal: { fontSize: 28, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  counterLabel: { color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "Poppins_400Regular", marginTop: 2 },
  content: { padding: 16 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, marginTop: 4 },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 14 },
  seeAll: { fontSize: 13, color: Colors.accent, fontFamily: "Poppins_600SemiBold" },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  actionCard: {
    width: "30%",
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  actionIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  actionLabel: { fontSize: 12, color: Colors.gray700, fontFamily: "Poppins_500Medium", textAlign: "center" },
  orderCard: { marginBottom: 10 },
  orderTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  orderNum: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  orderParty: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  orderBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderDate: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  orderAmount: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
});
