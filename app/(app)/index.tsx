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
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Order, OrderStatus } from "@/lib/mockApi";
import * as Haptics from "expo-haptics";

const TCL_GREEN = "#0A6B3C";
const TCL_GREEN_LIGHT = "#E6F4ED";
const TCL_GREEN_DARK = "#085530";

const STATUS_FILTERS: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "outstanding", label: "Outstanding" },
  { key: "processing", label: "Processing" },
  { key: "partiallysupplied", label: "Partial Supply" },
  { key: "approved", label: "Approved" },
  { key: "cancelled", label: "Cancelled" },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  outstanding: "Outstanding",
  processing: "Processing",
  partiallysupplied: "Partial Supply",
  approved: "Approved",
  cancelled: "Cancelled",
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filtered, setFiltered] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState<"all" | OrderStatus>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    const data = await MockAPI.orders.getAll();
    setOrders(data);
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
          o.id.includes(q) ||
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

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: topPad }]}>
        <ActivityIndicator color={TCL_GREEN} size="large" />
        <Text style={styles.loadingText}>Loading orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <Feather name="arrow-left" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>My Old Orders Dashboard</Text>
      </View>

      <View style={styles.searchRow}>
        <Feather name="search" size={15} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by ID or party..."
          value={search}
          onChangeText={setSearch}
          placeholderTextColor="#999"
        />
        {!!search && (
          <Pressable onPress={() => setSearch("")} hitSlop={8}>
            <Feather name="x" size={15} color="#999" />
          </Pressable>
        )}
      </View>

      <FlatList
        horizontal
        data={STATUS_FILTERS}
        keyExtractor={(s) => s.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.filterChip, item.key === activeStatus && styles.filterChipActive]}
            onPress={() => {
              Haptics.selectionAsync();
              setActiveStatus(item.key);
            }}
          >
            <Text style={[styles.filterText, item.key === activeStatus && styles.filterTextActive]}>
              {item.label}
            </Text>
          </Pressable>
        )}
      />

      <View style={styles.tableHeader}>
        <Text style={[styles.colHead, styles.colId]}>ID</Text>
        <Text style={[styles.colHead, styles.colDate]}>DATE</Text>
        <Text style={[styles.colHead, styles.colParty]}>PARTY</Text>
        <Text style={[styles.colHead, styles.colStatus]}>STATUS</Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={TCL_GREEN} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="inbox" size={44} color="#ccc" />
            <Text style={styles.emptyText}>No orders found</Text>
          </View>
        }
        renderItem={({ item: order }) => (
          <Pressable
            onPress={() => router.push({ pathname: "/(app)/orders/[id]", params: { id: order.id } })}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.82 : 1 }]}
          >
            <Text style={[styles.cell, styles.colId, styles.cellId]}>{order.id}</Text>
            <Text style={[styles.cell, styles.colDate]}>
              {order.createdAt ? order.createdAt.substring(0, 10) : "—"}
            </Text>
            <Text style={[styles.cell, styles.colParty]} numberOfLines={2}>
              {order.partyName}
            </Text>
            <View style={[styles.colStatus, styles.statusCell]}>
              <View style={[styles.statusPill, { backgroundColor: getStatusBg(order.status) }]}>
                <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                  {STATUS_LABELS[order.status] || order.status}
                </Text>
              </View>
            </View>
          </Pressable>
        )}
      />

      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={() => router.push("/(app)/orders/create")}
      >
        <Feather name="plus" size={26} color="#fff" />
      </Pressable>
    </View>
  );
}

function getStatusColor(status: OrderStatus): string {
  switch (status) {
    case "approved": return "#0A6B3C";
    case "processing": return "#1D4ED8";
    case "partiallysupplied": return "#7C3AED";
    case "cancelled": return "#DC2626";
    default: return "#0A6B3C";
  }
}

function getStatusBg(status: OrderStatus): string {
  switch (status) {
    case "approved": return "#E6F4ED";
    case "processing": return "#DBEAFE";
    case "partiallysupplied": return "#EDE9FE";
    case "cancelled": return "#FEE2E2";
    default: return "#E6F4ED";
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F5F5F5", gap: 12 },
  loadingText: { fontSize: 14, color: "#666", fontFamily: "Poppins_400Regular" },

  header: {
    backgroundColor: TCL_GREEN,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 12,
  },
  backBtn: { padding: 2 },
  headerTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
    flex: 1,
    textAlign: "center",
    marginRight: 34,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 4,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  searchInput: { flex: 1, fontSize: 13, color: "#333", fontFamily: "Poppins_400Regular" },

  filterList: { paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: "#E8E8E8",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  filterChipActive: { backgroundColor: TCL_GREEN, borderColor: TCL_GREEN_DARK },
  filterText: { fontSize: 12, color: "#555", fontFamily: "Poppins_500Medium" },
  filterTextActive: { color: "#fff" },

  tableHeader: {
    flexDirection: "row",
    backgroundColor: TCL_GREEN,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  colHead: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
    textAlign: "center",
  },

  colId: { width: 60 },
  colDate: { width: 90, textAlign: "center" },
  colParty: { flex: 1, textAlign: "center" },
  colStatus: { width: 90, alignItems: "center" },

  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: TCL_GREEN,
    borderRadius: 8,
    marginHorizontal: 10,
    marginVertical: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  cell: {
    fontSize: 12,
    color: "#333",
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },
  cellId: { fontWeight: "700", fontFamily: "Poppins_700Bold", color: "#111" },
  statusCell: { justifyContent: "center" },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    alignItems: "center",
  },
  statusText: { fontSize: 10, fontWeight: "600", fontFamily: "Poppins_600SemiBold" },

  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyText: { fontSize: 14, color: "#999", fontFamily: "Poppins_400Regular" },

  fab: {
    position: "absolute",
    right: 18,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: TCL_GREEN,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: TCL_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
});
