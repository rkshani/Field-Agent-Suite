import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, LedgerEntry, formatCurrency, formatDate } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";

const VIEWS = ["Mini", "Full"] as const;
type ViewType = typeof VIEWS[number];

export default function LedgerScreen() {
  const insets = useSafeAreaInsets();
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [summary, setSummary] = useState({ totalDebit: 0, totalCredit: 0, netBalance: 0 });
  const [activeView, setActiveView] = useState<ViewType>("Mini");
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    const [data, s] = await Promise.all([MockAPI.ledger.getAll(), MockAPI.ledger.getSummary()]);
    setEntries(data);
    setSummary(s);
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleGeneratePDF = () => {
    Alert.alert("Generate PDF", "PDF generation will be available with real API integration. The ledger data will be formatted and sent via WhatsApp/Email.", [{ text: "OK" }]);
  };

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.gray50 }}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Debit</Text>
          <Text style={[styles.summaryValue, { color: Colors.danger }]}>{formatCurrency(summary.totalDebit)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Credit</Text>
          <Text style={[styles.summaryValue, { color: Colors.accent }]}>{formatCurrency(summary.totalCredit)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Net Balance</Text>
          <Text style={[styles.summaryValue, { color: Colors.primary }]}>{formatCurrency(summary.netBalance)}</Text>
        </View>
      </View>

      <View style={styles.toolBar}>
        <View style={styles.tabBar}>
          {VIEWS.map((v) => (
            <Pressable
              key={v}
              style={[styles.tab, activeView === v && styles.tabActive]}
              onPress={() => setActiveView(v)}
            >
              <Text style={[styles.tabText, activeView === v && styles.tabTextActive]}>{v} Ledger</Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={styles.pdfBtn} onPress={handleGeneratePDF}>
          <Feather name="download" size={16} color={Colors.white} />
          <Text style={styles.pdfBtnText}>PDF</Text>
        </Pressable>
      </View>

      <FlatList
        data={entries}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        scrollEnabled={!!entries.length}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="book" size={48} color={Colors.gray300} />
            <Text style={styles.emptyText}>No ledger entries found</Text>
          </View>
        }
        renderItem={({ item: entry }) => (
          <Card padding={14}>
            <View style={styles.entryRow}>
              <View style={[styles.entryIcon, { backgroundColor: entry.type === "debit" ? "#FEE2E2" : Colors.accentLight }]}>
                <Feather name={entry.type === "debit" ? "arrow-up-right" : "arrow-down-left"} size={16} color={entry.type === "debit" ? Colors.danger : Colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryDesc}>{entry.description}</Text>
                <Text style={styles.entryParty}>{entry.partyName}</Text>
                {activeView === "Full" && <Text style={styles.entryRef}>Ref: {entry.reference}</Text>}
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={[styles.entryAmount, { color: entry.type === "debit" ? Colors.danger : Colors.accent }]}>
                  {entry.type === "debit" ? "+" : "-"}{formatCurrency(entry.amount)}
                </Text>
                <Text style={styles.entryDate}>{formatDate(entry.date)}</Text>
              </View>
            </View>
            {activeView === "Full" && (
              <View style={styles.balanceRow}>
                <Text style={styles.balanceLabel}>Running Balance</Text>
                <Text style={styles.balanceValue}>{formatCurrency(entry.balance)}</Text>
              </View>
            )}
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: { flexDirection: "row", backgroundColor: Colors.primary, padding: 16 },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryLabel: { color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "Poppins_400Regular" },
  summaryValue: { fontSize: 14, fontWeight: "700", fontFamily: "Poppins_700Bold", marginTop: 3 },
  summaryDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.2)", marginVertical: 4 },
  toolBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: Colors.white, paddingLeft: 16, paddingRight: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  tabBar: { flexDirection: "row", gap: 0 },
  tab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_500Medium" },
  tabTextActive: { color: Colors.white, fontFamily: "Poppins_600SemiBold" },
  pdfBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.danger, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  pdfBtnText: { color: Colors.white, fontSize: 13, fontWeight: "600", fontFamily: "Poppins_600SemiBold" },
  entryRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  entryIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 2 },
  entryDesc: { fontSize: 13, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  entryParty: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  entryRef: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  entryAmount: { fontSize: 14, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  entryDate: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 3 },
  balanceRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: Colors.gray100 },
  balanceLabel: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  balanceValue: { fontSize: 12, fontWeight: "600", color: Colors.gray700, fontFamily: "Poppins_600SemiBold" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 15, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
});
