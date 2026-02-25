import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/context/AuthContext";
import { MockAPI, Order, formatCurrency, formatDate } from "@/lib/mockApi";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

const STATUSES = ["all", "pending", "processing", "dispatched", "delivered", "cancelled"] as const;
type FilterStatus = typeof STATUSES[number];

export default function HomeScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filtered, setFiltered] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState<FilterStatus>("all");
  const [counts, setCounts] = useState({ today: 0, total: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    const [data, c] = await Promise.all([
      MockAPI.orders.getAll(),
      MockAPI.orders.getCount(),
    ]);
    setOrders(data);
    setCounts(c);
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = [...orders];
    if (activeStatus !== "all") result = result.filter((o) => o.status === activeStatus);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.partyName.toLowerCase().includes(q)
      );
    }
    setFiltered(result);
  }, [orders, activeStatus, search]);

  const onRefresh = async () => {
    setRefreshing(true);
    MockAPI.orders.invalidateCache();
    await fetchData();
    setRefreshing(false);
  };

  const renderHeader = () => (
    <View>
      <LinearGradient colors={[Colors.primary, "#0D2045"]} style={styles.hero}>
        <View style={styles.heroGreet}>
          <View>
            <Text style={styles.greetText}>Welcome back,</Text>
            <Text style={styles.greetName}>{user?.name}</Text>
            <Text style={styles.greetArea}>{user?.area}</Text>
          </View>
          <View style={styles.dateChip}>
            <Text style={styles.dateDay}>
              {new Date().toLocaleDateString("en-PK", { day: "numeric" })}
            </Text>
            <Text style={styles.dateMonth}>
              {new Date().toLocaleDateString("en-PK", { month: "short" })}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatBox label="Today" value={counts.today} color="#34D399" />
          <View style={styles.statsDivider} />
          <StatBox label="Total" value={counts.total} color="#60A5FA" />
          <View style={styles.statsDivider} />
          <StatBox label="Pending" value={counts.pending} color="#FBBF24" />
        </View>
      </LinearGradient>

      <View style={styles.searchBar}>
        <Feather name="search" size={16} color={Colors.gray400} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search orders or parties..."
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={Colors.gray400}
        />
        {!!search && (
          <Pressable onPress={() => setSearch("")} hitSlop={8}>
            <Feather name="x-circle" size={16} color={Colors.gray400} />
          </Pressable>
        )}
      </View>

      <FlatList
        horizontal
        data={STATUSES}
        keyExtractor={(s) => s}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.filterChip, item === activeStatus && styles.filterChipActive]}
            onPress={() => {
              Haptics.selectionAsync();
              setActiveStatus(item);
            }}
          >
            <Text style={[styles.filterText, item === activeStatus && styles.filterTextActive]}>
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </Text>
          </Pressable>
        )}
      />

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>
          {filtered.length} {activeStatus === "all" ? "Orders" : activeStatus.charAt(0).toUpperCase() + activeStatus.slice(1) + " Orders"}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={Colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: insets.bottom + 90 }}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
        }
        scrollEnabled
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="inbox" size={52} color={Colors.gray300} />
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptyText}>
              {search ? "Try a different search term" : "Tap + to create your first order"}
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item: order }) => (
          <Pressable
            onPress={() =>
              router.push({ pathname: "/(app)/orders/[id]", params: { id: order.id } })
            }
            style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
          >
            <Card>
              <View style={styles.orderTop}>
                <View style={styles.orderLeft}>
                  <Text style={styles.orderNum}>{order.orderNumber}</Text>
                  <Text style={styles.orderParty}>{order.partyName}</Text>
                </View>
                <StatusBadge status={order.status} size="sm" />
              </View>

              <View style={styles.orderBottom}>
                {order.items.length > 0 && (
                  <View style={styles.orderMeta}>
                    <Feather name="package" size={12} color={Colors.gray400} />
                    <Text style={styles.orderMetaText}>{order.items.length} items</Text>
                  </View>
                )}
                <View style={styles.orderMeta}>
                  <Feather name="calendar" size={12} color={Colors.gray400} />
                  <Text style={styles.orderMetaText}>{formatDate(order.createdAt)}</Text>
                </View>
                <Text style={styles.orderAmount}>{formatCurrency(order.total)}</Text>
              </View>
            </Card>
          </Pressable>
        )}
      />

      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={() => router.push("/(app)/orders/create")}
      >
        <Feather name="plus" size={28} color={Colors.white} />
      </Pressable>
    </View>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  hero: { padding: 20, paddingBottom: 24 },
  heroGreet: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 },
  greetText: { color: "rgba(255,255,255,0.55)", fontSize: 13, fontFamily: "Poppins_400Regular" },
  greetName: { color: Colors.white, fontSize: 20, fontWeight: "700", fontFamily: "Poppins_700Bold", marginTop: 2 },
  greetArea: { color: "rgba(255,255,255,0.45)", fontSize: 12, fontFamily: "Poppins_400Regular", marginTop: 2 },
  dateChip: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    minWidth: 54,
  },
  dateDay: { color: Colors.white, fontSize: 22, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  dateMonth: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Poppins_400Regular" },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  statBox: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 26, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  statLabel: { color: "rgba(255,255,255,0.55)", fontSize: 11, fontFamily: "Poppins_400Regular", marginTop: 2 },
  statsDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.15)", marginVertical: 4 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.white,
    marginHorizontal: 14,
    marginTop: 14,
    marginBottom: 4,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_400Regular" },
  filterList: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.gray100,
  },
  filterChipActive: { backgroundColor: Colors.primary },
  filterText: { fontSize: 13, color: Colors.gray600, fontFamily: "Poppins_500Medium" },
  filterTextActive: { color: Colors.white },
  listHeader: { paddingHorizontal: 2, marginBottom: 10 },
  listTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray700, fontFamily: "Poppins_700Bold" },
  orderTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  orderLeft: { flex: 1, marginRight: 10 },
  orderNum: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  orderParty: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  orderBottom: { flexDirection: "row", alignItems: "center", gap: 12 },
  orderMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  orderMetaText: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  orderAmount: { marginLeft: "auto", fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: Colors.gray700, fontFamily: "Poppins_700Bold" },
  emptyText: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_400Regular", textAlign: "center" },
  fab: {
    position: "absolute",
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
});
