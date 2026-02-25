import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Pressable,
  RefreshControl,
  Platform,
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
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    const [r, d] = await Promise.all([MockAPI.receipts.getAll(), MockAPI.deposits.getAll()]);
    setReceipts(r);
    setDeposits(d);
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const totalReceipts = receipts.reduce((s, r) => s + r.amount, 0);
  const totalDeposits = deposits.reduce((s, d) => s + d.amount, 0);
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const PAYMENT_MODE_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
    cash: "dollar-sign",
    cheque: "file-text",
    transfer: "send",
    cod: "package",
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.gray50 }}>
      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Receipts</Text>
          <Text style={[styles.summaryValue, { color: Colors.accent }]}>{formatCurrency(totalReceipts)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Deposits</Text>
          <Text style={[styles.summaryValue, { color: Colors.info }]}>{formatCurrency(totalDeposits)}</Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <Pressable style={styles.actionBtn} onPress={() => router.push("/(app)/payments/add-receipt" as any)}>
          <Feather name="plus-circle" size={18} color={Colors.accent} />
          <Text style={styles.actionBtnText}>Add Receipt</Text>
        </Pressable>
        <Pressable style={styles.actionBtn} onPress={() => router.push("/(app)/payments/deposit" as any)}>
          <Feather name="arrow-down-circle" size={18} color={Colors.info} />
          <Text style={styles.actionBtnText}>Deposit Entry</Text>
        </Pressable>
        <Pressable style={styles.actionBtn} onPress={() => router.push("/(app)/payments/visits" as any)}>
          <Feather name="map-pin" size={18} color={Colors.warning} />
          <Text style={styles.actionBtnText}>Visits</Text>
        </Pressable>
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
          </Pressable>
        ))}
      </View>

      {activeTab === "Receipts" ? (
        <FlatList
          data={receipts}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20, gap: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          scrollEnabled={!!receipts.length}
          ListEmptyComponent={<View style={styles.empty}><Feather name="inbox" size={48} color={Colors.gray300} /><Text style={styles.emptyText}>No receipts yet</Text></View>}
          renderItem={({ item: receipt }) => (
            <Card>
              <View style={styles.receiptHeader}>
                <View style={[styles.modeIcon, { backgroundColor: Colors.accentLight }]}>
                  <Feather name={PAYMENT_MODE_ICONS[receipt.paymentMode] ?? "credit-card"} size={16} color={Colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.receiptNum}>{receipt.receiptNumber}</Text>
                  <Text style={styles.receiptParty}>{receipt.partyName}</Text>
                </View>
                <Text style={styles.receiptAmount}>{formatCurrency(receipt.amount)}</Text>
              </View>
              <View style={styles.receiptFooter}>
                <Text style={styles.receiptMeta}>{receipt.paymentMode.toUpperCase()}{receipt.reference ? ` • ${receipt.reference}` : ""}</Text>
                <Text style={styles.receiptDate}>{formatDate(receipt.createdAt)}</Text>
              </View>
              {receipt.notes && <Text style={styles.receiptNotes}>{receipt.notes}</Text>}
            </Card>
          )}
        />
      ) : (
        <FlatList
          data={deposits}
          keyExtractor={(d) => d.id}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20, gap: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          scrollEnabled={!!deposits.length}
          ListEmptyComponent={<View style={styles.empty}><Feather name="inbox" size={48} color={Colors.gray300} /><Text style={styles.emptyText}>No deposits yet</Text></View>}
          renderItem={({ item: dep }) => (
            <Card>
              <View style={styles.receiptHeader}>
                <View style={[styles.modeIcon, { backgroundColor: "#DBEAFE" }]}>
                  <Feather name="arrow-down-circle" size={16} color={Colors.info} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.receiptNum}>{dep.depositNumber}</Text>
                  <Text style={styles.receiptParty}>{dep.bankName}</Text>
                </View>
                <Text style={styles.receiptAmount}>{formatCurrency(dep.amount)}</Text>
              </View>
              <View style={styles.receiptFooter}>
                <Text style={styles.receiptMeta}>Ref: {dep.reference}</Text>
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
  summaryBar: { flexDirection: "row", backgroundColor: Colors.primary, padding: 16 },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryLabel: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Poppins_400Regular" },
  summaryValue: { fontSize: 18, fontWeight: "700", fontFamily: "Poppins_700Bold", marginTop: 3 },
  summaryDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.2)", marginVertical: 4 },
  actionRow: { flexDirection: "row", backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12 },
  actionBtnText: { fontSize: 12, fontWeight: "600", color: Colors.gray700, fontFamily: "Poppins_600SemiBold" },
  tabBar: { flexDirection: "row", backgroundColor: Colors.white, paddingHorizontal: 16, gap: 0, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  tab: { flex: 1, paddingVertical: 12, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: Colors.accent },
  tabText: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_500Medium" },
  tabTextActive: { color: Colors.accent, fontFamily: "Poppins_600SemiBold" },
  receiptHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  modeIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  receiptNum: { fontSize: 13, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  receiptParty: { fontSize: 12, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  receiptAmount: { fontSize: 16, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  receiptFooter: { flexDirection: "row", justifyContent: "space-between" },
  receiptMeta: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  receiptDate: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  receiptNotes: { fontSize: 12, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 8, borderTopWidth: 1, borderTopColor: Colors.gray100, paddingTop: 8 },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 15, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
});
