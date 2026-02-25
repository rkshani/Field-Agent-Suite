import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Party, formatCurrency } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";

export default function VisitsScreen() {
  const insets = useSafeAreaInsets();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    const data = await MockAPI.parties.getRemainingVisits();
    setParties(data);
  };

  useEffect(() => { fetchData().finally(() => setLoading(false)); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;
  const totalBalance = parties.reduce((s, p) => s + p.balance, 0);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.gray50 }}>
      <View style={styles.summaryBar}>
        <Feather name="map-pin" size={20} color={Colors.warning} />
        <View>
          <Text style={styles.summaryLabel}>{parties.length} parties to visit</Text>
          <Text style={styles.summaryValue}>Total Recoverable: {formatCurrency(totalBalance)}</Text>
        </View>
      </View>

      <FlatList
        data={parties}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        scrollEnabled={!!parties.length}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="check-circle" size={48} color={Colors.accent} />
            <Text style={styles.emptyTitle}>All Clear!</Text>
            <Text style={styles.emptyText}>No outstanding visits remaining</Text>
          </View>
        }
        renderItem={({ item: party }) => (
          <Card>
            <View style={styles.partyRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{party.name[0]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.partyName}>{party.name}</Text>
                <Text style={styles.partySub}>{party.area}, {party.city}</Text>
                <Text style={styles.partyPhone}>{party.phone}</Text>
              </View>
              <View style={styles.balanceBox}>
                <Text style={styles.balanceLabel}>Balance</Text>
                <Text style={styles.balanceValue}>{formatCurrency(party.balance)}</Text>
              </View>
            </View>
            <View style={styles.actions}>
              <Pressable
                style={[styles.actionBtn, { backgroundColor: Colors.accentLight }]}
                onPress={() => router.push({ pathname: "/(app)/parties/[id]", params: { id: party.id } })}
              >
                <Feather name="eye" size={14} color={Colors.accent} />
                <Text style={[styles.actionBtnText, { color: Colors.accent }]}>View</Text>
              </Pressable>
              <Pressable
                style={[styles.actionBtn, { backgroundColor: "#FEF3C7" }]}
                onPress={() => router.push("/(app)/payments/add-receipt" as any)}
              >
                <Feather name="plus-circle" size={14} color={Colors.warning} />
                <Text style={[styles.actionBtnText, { color: Colors.warning }]}>Add Receipt</Text>
              </Pressable>
            </View>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  summaryBar: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Colors.white, padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  summaryLabel: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_400Regular" },
  summaryValue: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginTop: 2 },
  partyRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: Colors.white, fontSize: 18, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  partyName: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  partySub: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 1 },
  partyPhone: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 1 },
  balanceBox: { alignItems: "flex-end" },
  balanceLabel: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  balanceValue: { fontSize: 14, fontWeight: "700", color: Colors.accent, fontFamily: "Poppins_700Bold" },
  actions: { flexDirection: "row", gap: 10, borderTopWidth: 1, borderTopColor: Colors.gray100, paddingTop: 12 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8, borderRadius: 8 },
  actionBtnText: { fontSize: 13, fontWeight: "600", fontFamily: "Poppins_600SemiBold" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  emptyText: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
});
