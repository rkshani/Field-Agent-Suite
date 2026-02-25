import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  RefreshControl,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Order, formatCurrency, formatDate } from "@/lib/mockApi";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

const STATUSES = ["all", "pending", "processing", "dispatched", "delivered", "cancelled"] as const;
type FilterStatus = typeof STATUSES[number];

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filtered, setFiltered] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<FilterStatus>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = async () => {
    const data = await MockAPI.orders.getAll();
    setOrders(data);
  };

  useEffect(() => {
    fetchOrders().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = [...orders];
    if (status !== "all") result = result.filter((o) => o.status === status);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) => o.orderNumber.toLowerCase().includes(q) || o.partyName.toLowerCase().includes(q)
      );
    }
    setFiltered(result);
  }, [orders, status, search]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  };

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Feather name="search" size={16} color={Colors.gray400} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search orders..."
            value={search}
            onChangeText={setSearch}
            placeholderTextColor={Colors.gray400}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={Colors.gray400} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View>
        <FlatList
          horizontal
          data={STATUSES}
          keyExtractor={(s) => s}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.filterChip, item === status && styles.filterChipActive]}
              onPress={() => {
                Haptics.selectionAsync();
                setStatus(item);
              }}
            >
              <Text style={[styles.filterText, item === status && styles.filterTextActive]}>
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </Text>
            </Pressable>
          )}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 80, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        scrollEnabled={!!filtered.length}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="shopping-bag" size={48} color={Colors.gray300} />
            <Text style={styles.emptyText}>No orders found</Text>
          </View>
        }
        renderItem={({ item: order }) => (
          <Pressable
            onPress={() => router.push({ pathname: "/(app)/orders/[id]", params: { id: order.id } })}
            style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
          >
            <Card>
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderNum}>{order.orderNumber}</Text>
                  <Text style={styles.orderParty}>{order.partyName}</Text>
                </View>
                <StatusBadge status={order.status} size="sm" />
              </View>
              <View style={styles.orderMeta}>
                <View style={styles.metaItem}>
                  <Feather name="package" size={13} color={Colors.gray400} />
                  <Text style={styles.metaText}>{order.items.length} items</Text>
                </View>
                <View style={styles.metaItem}>
                  <Feather name="calendar" size={13} color={Colors.gray400} />
                  <Text style={styles.metaText}>{formatDate(order.createdAt)}</Text>
                </View>
                <Text style={styles.orderAmount}>{formatCurrency(order.total)}</Text>
              </View>
            </Card>
          </Pressable>
        )}
      />

      <Pressable
        style={[styles.fab, { bottom: bottomInset + 20 }]}
        onPress={() => router.push("/(app)/orders/create" as any)}
      >
        <Feather name="plus" size={26} color={Colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  topBar: { padding: 12, paddingBottom: 8, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.gray50, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  searchInput: { flex: 1, fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_400Regular" },
  filterList: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: Colors.gray100 },
  filterChipActive: { backgroundColor: Colors.primary },
  filterText: { fontSize: 13, color: Colors.gray600, fontFamily: "Poppins_500Medium" },
  filterTextActive: { color: Colors.white },
  orderHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  orderNum: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  orderParty: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  orderMeta: { flexDirection: "row", alignItems: "center", gap: 14 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  orderAmount: { marginLeft: "auto", fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 15, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
});
