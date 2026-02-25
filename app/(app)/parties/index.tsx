import React, { useEffect, useState } from "react";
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
import { MockAPI, Party, formatCurrency } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";

export default function PartiesScreen() {
  const insets = useSafeAreaInsets();
  const [parties, setParties] = useState<Party[]>([]);
  const [filtered, setFiltered] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchParties = async () => {
    const data = await MockAPI.parties.getAll();
    setParties(data);
    setFiltered(data);
  };

  useEffect(() => {
    fetchParties().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!search.trim()) {
      setFiltered(parties);
      return;
    }
    const q = search.toLowerCase();
    setFiltered(
      parties.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.area.toLowerCase().includes(q) ||
          p.phone.includes(q)
      )
    );
  }, [parties, search]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchParties();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Feather name="search" size={16} color={Colors.gray400} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, city, area..."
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
        <Text style={styles.countText}>{filtered.length} parties</Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 90, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        scrollEnabled
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={52} color={Colors.gray300} />
            <Text style={styles.emptyTitle}>No parties found</Text>
            <Text style={styles.emptyText}>
              {search ? "Try a different search term" : "Tap + to add your first party"}
            </Text>
          </View>
        }
        renderItem={({ item: party }) => (
          <Pressable
            onPress={() =>
              router.push({ pathname: "/(app)/parties/[id]", params: { id: party.id } })
            }
            style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
          >
            <Card>
              <View style={styles.partyHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{party.name[0].toUpperCase()}</Text>
                </View>
                <View style={styles.partyInfo}>
                  <Text style={styles.partyName} numberOfLines={1}>{party.name}</Text>
                  <Text style={styles.partySub}>{party.area}, {party.city}</Text>
                </View>
                <View style={[
                  styles.balanceBadge,
                  {
                    backgroundColor:
                      party.balance < 0 ? "#FEE2E2"
                      : party.balance === 0 ? Colors.gray100
                      : Colors.accentLight,
                  },
                ]}>
                  <Text style={[
                    styles.balanceText,
                    {
                      color:
                        party.balance < 0 ? Colors.danger
                        : party.balance === 0 ? Colors.gray400
                        : Colors.accent,
                    },
                  ]}>
                    {formatCurrency(party.balance)}
                  </Text>
                </View>
              </View>

              <View style={styles.partyFooter}>
                <View style={styles.metaItem}>
                  <Feather name="phone" size={12} color={Colors.gray400} />
                  <Text style={styles.metaText}>{party.phone}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Feather name="credit-card" size={12} color={Colors.gray400} />
                  <Text style={styles.metaText}>{formatCurrency(party.creditLimit)} limit</Text>
                </View>
                {party.bankAccounts.length > 0 && (
                  <View style={styles.metaItem}>
                    <Feather name="home" size={12} color={Colors.gray400} />
                    <Text style={styles.metaText}>{party.bankAccounts.length} bank{party.bankAccounts.length > 1 ? "s" : ""}</Text>
                  </View>
                )}
              </View>
            </Card>
          </Pressable>
        )}
      />

      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={() => router.push("/(app)/parties/add")}
      >
        <Feather name="plus" size={28} color={Colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  topBar: {
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
    gap: 8,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.gray50,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_400Regular" },
  countText: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  partyHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { color: Colors.white, fontSize: 18, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  partyInfo: { flex: 1 },
  partyName: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  partySub: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  balanceBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, flexShrink: 0 },
  balanceText: { fontSize: 12, fontWeight: "600", fontFamily: "Poppins_600SemiBold" },
  partyFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
    paddingTop: 10,
  },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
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
