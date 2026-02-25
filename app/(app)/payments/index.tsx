import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Receipt, DepositEntry, formatCurrency, formatDate } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";

const TABS = ["Receipts", "Deposits"] as const;
type Tab = typeof TABS[number];

export default function PaymentsScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<Tab>("Receipts");
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [deposits, setDeposits] = useState<DepositEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    const [r, d] = await Promise.all([
      MockAPI.receipts.getAll(),
      MockAPI.deposits.getAll(),
    ]);
    setReceipts(r);
    setDeposits(d);
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const totalReceipts = receipts.reduce((s, r) => s + r.amount, 0);
  const totalDeposits = deposits.reduce((s, d) => s + d.amount, 0);

  const PAYMENT_MODE_ICONS: Record<string, { icon: keyof typeof Feather.glyphMap; color: string; bg: string }> = {
    cash: { icon: "dollar-sign", color: Colors.accent, bg: Colors.accentLight },
    cheque: { icon: "file-text", color: Colors.info, bg: "#DBEAFE" },
    transfer: { icon: "send", color: Colors.purple, bg: "#EDE9FE" },
    cod: { icon: "package", color: Colors.warning, bg: "#FEF3C7" },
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
      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Receipts</Text>
          <Text style={[styles.summaryValue, { color: "#34D399" }]}>{formatCurrency(totalReceipts)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Deposits</Text>
          <Text style={[styles.summaryValue, { color: "#60A5FA" }]}>{formatCurrency(totalDeposits)}</Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <Pressable
          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.8 : 1 }]}
          onPress={() => router.push("/(app)/payments/add-receipt")}
        >
          <Feather name="plus-circle" size={18} color={Colors.accent} />
          <Text style={[styles.actionBtnText, { color: Colors.accent }]}>Add Receipt</Text>
        </Pressable>
        <View style={styles.actionBtnDivider} />
        <Pressable
          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.8 : 1 }]}
          onPress={() => router.push("/(app)/payments/deposit")}
        >
          <Feather name="arrow-down-circle" size={18} color={Colors.info} />
          <Text style={[styles.actionBtnText, { color: Colors.info }]}>Deposit Entry</Text>
        </Pressable>
        <View style={styles.actionBtnDivider} />
        <Pressable
          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.8 : 1 }]}
          onPress={() => router.push("/(app)/payments/visits")}
        >
          <Feather name="map-pin" size={18} color={Colors.warning} />
          <Text style={[styles.actionBtnText, { color: Colors.warning }]}>Visits</Text>
        </Pressable>
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab} ({tab === "Receipts" ? receipts.length : deposits.length})
            </Text>
          </Pressable>
        ))}
      </View>

      {activeTab === "Receipts" ? (
        <FlatList
          data={receipts}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 20, gap: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          scrollEnabled
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="inbox" size={52} color={Colors.gray300} />
              <Text style={styles.emptyTitle}>No receipts yet</Text>
              <Text style={styles.emptyText}>Tap "Add Receipt" to record a payment</Text>
            </View>
          }
          renderItem={({ item: receipt }) => {
            const modeConfig = PAYMENT_MODE_ICONS[receipt.paymentMode] ?? PAYMENT_MODE_ICONS.cash;
            return (
              <Card>
                <View style={styles.receiptHeader}>
                  <View style={[styles.modeIcon, { backgroundColor: modeConfig.bg }]}>
                    <Feather name={modeConfig.icon} size={17} color={modeConfig.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.receiptNum}>{receipt.receiptNumber}</Text>
                    <Text style={styles.receiptParty}>{receipt.partyName}</Text>
                  </View>
                  <Text style={styles.receiptAmount}>{formatCurrency(receipt.amount)}</Text>
                </View>
                <View style={styles.receiptFooter}>
                  <View style={styles.modeBadge}>
                    <Text style={styles.modeBadgeText}>{receipt.paymentMode.toUpperCase()}</Text>
                  </View>
                  {receipt.reference && (
                    <Text style={styles.receiptRef}>Ref: {receipt.reference}</Text>
                  )}
                  <Text style={styles.receiptDate}>{formatDate(receipt.createdAt)}</Text>
                </View>
                {receipt.notes && (
                  <Text style={styles.receiptNotes}>{receipt.notes}</Text>
                )}
              </Card>
            );
          }}
        />
      ) : (
        <FlatList
          data={deposits}
          keyExtractor={(d) => d.id}
          contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 20, gap: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          scrollEnabled
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="inbox" size={52} color={Colors.gray300} />
              <Text style={styles.emptyTitle}>No deposits yet</Text>
              <Text style={styles.emptyText}>Tap "Deposit Entry" to record a deposit</Text>
            </View>
          }
          renderItem={({ item: dep }) => (
            <Card>
              <View style={styles.receiptHeader}>
                <View style={[styles.modeIcon, { backgroundColor: "#DBEAFE" }]}>
                  <Feather name="arrow-down-circle" size={17} color={Colors.info} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.receiptNum}>{dep.depositNumber}</Text>
                  <Text style={styles.receiptParty}>{dep.bankName}</Text>
                </View>
                <Text style={styles.receiptAmount}>{formatCurrency(dep.amount)}</Text>
              </View>
              <View style={styles.receiptFooter}>
                <Text style={styles.receiptRef}>Ref: {dep.reference}</Text>
                <Text style={styles.receiptDate}>{dep.depositDate}</Text>
              </View>
            </Card>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  summaryBar: {
    flexDirection: "row",
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryLabel: { color: "rgba(255,255,255,0.55)", fontSize: 12, fontFamily: "Poppins_400Regular" },
  summaryValue: { fontSize: 18, fontWeight: "700", fontFamily: "Poppins_700Bold", marginTop: 4 },
  summaryDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.15)", marginVertical: 4 },
  actionRow: {
    flexDirection: "row",
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 13,
  },
  actionBtnText: { fontSize: 12, fontWeight: "600", fontFamily: "Poppins_600SemiBold" },
  actionBtnDivider: { width: 1, backgroundColor: Colors.gray100, marginVertical: 8 },
  tabBar: {
    flexDirection: "row",
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  tab: {
    flex: 1,
    paddingVertical: 13,
    alignItems: "center",
    borderBottomWidth: 2.5,
    borderBottomColor: "transparent",
  },
  tabActive: { borderBottomColor: Colors.accent },
  tabText: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_500Medium" },
  tabTextActive: { color: Colors.accent, fontFamily: "Poppins_600SemiBold" },
  receiptHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  modeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  receiptNum: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  receiptParty: { fontSize: 12, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  receiptAmount: { fontSize: 16, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", flexShrink: 0 },
  receiptFooter: { flexDirection: "row", alignItems: "center", gap: 10 },
  modeBadge: {
    backgroundColor: Colors.gray100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  modeBadgeText: { fontSize: 10, fontWeight: "700", color: Colors.gray600, fontFamily: "Poppins_700Bold", letterSpacing: 0.5 },
  receiptRef: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular", flex: 1 },
  receiptDate: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginLeft: "auto" },
  receiptNotes: {
    fontSize: 12,
    color: Colors.gray500,
    fontFamily: "Poppins_400Regular",
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
    paddingTop: 10,
  },
  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: Colors.gray700, fontFamily: "Poppins_700Bold" },
  emptyText: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_400Regular", textAlign: "center" },
});
