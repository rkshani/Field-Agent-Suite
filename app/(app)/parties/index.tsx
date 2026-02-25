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
  };

  useEffect(() => {
    fetchParties().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!search.trim()) return setFiltered(parties);
    const q = search.toLowerCase();
    setFiltered(parties.filter((p) => p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q) || p.area.toLowerCase().includes(q)));
  }, [parties, search]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchParties();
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
            placeholder="Search parties..."
            value={search}
            onChangeText={setSearch}
            placeholderTextColor={Colors.gray400}
          />
          {search ? <Pressable onPress={() => setSearch("")}><Feather name="x" size={16} color={Colors.gray400} /></Pressable> : null}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 80, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        scrollEnabled={!!filtered.length}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={48} color={Colors.gray300} />
            <Text style={styles.emptyText}>No parties found</Text>
          </View>
        }
        renderItem={({ item: party }) => (
          <Pressable
            onPress={() => router.push({ pathname: "/(app)/parties/[id]", params: { id: party.id } })}
            style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
          >
            <Card>
              <View style={styles.partyHeader}>
                <View style={styles.partyAvatar}>
                  <Text style={styles.partyAvatarText}>{party.name[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.partyName}>{party.name}</Text>
                  <Text style={styles.partySub}>{party.area}, {party.city}</Text>
                </View>
                <View style={[styles.balanceBadge, { backgroundColor: party.balance < 0 ? "#FEE2E2" : party.balance === 0 ? Colors.gray100 : Colors.accentLight }]}>
                  <Text style={[styles.balanceText, { color: party.balance < 0 ? Colors.danger : party.balance === 0 ? Colors.gray400 : Colors.accent }]}>
                    {party.balance < 0 ? "-" : ""}{formatCurrency(party.balance)}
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
                  <Text style={styles.metaText}>Limit: {formatCurrency(party.creditLimit)}</Text>
                </View>
              </View>
            </Card>
          </Pressable>
        )}
      />

      <Pressable
        style={[styles.fab, { bottom: bottomInset + 20 }]}
        onPress={() => router.push("/(app)/parties/add" as any)}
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
  partyHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  partyAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  partyAvatarText: { color: Colors.white, fontSize: 18, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  partyName: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  partySub: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  balanceBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  balanceText: { fontSize: 12, fontWeight: "600", fontFamily: "Poppins_600SemiBold" },
  partyFooter: { flexDirection: "row", gap: 16, borderTopWidth: 1, borderTopColor: Colors.gray100, paddingTop: 10 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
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
