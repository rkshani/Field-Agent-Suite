import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
  Pressable,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Party, formatCurrency } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";

export default function PartyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [party, setParty] = useState<Party | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) MockAPI.parties.getById(id).then(setParty).finally(() => setLoading(false));
  }, [id]);

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  if (loading) return <View style={styles.center}><ActivityIndicator color={Colors.accent} size="large" /></View>;
  if (!party) return <View style={styles.center}><Text style={styles.errorText}>Party not found</Text></View>;

  const balanceColor = party.balance < 0 ? Colors.danger : party.balance === 0 ? Colors.gray400 : Colors.accent;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20, gap: 14 }} showsVerticalScrollIndicator={false}>
      <Card>
        <View style={styles.partyHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{party.name[0]}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.partyName}>{party.name}</Text>
            <Text style={styles.partySub}>{party.area}, {party.city}</Text>
          </View>
        </View>
        <View style={styles.balanceBox}>
          <View style={{ flex: 1 }}>
            <Text style={styles.balanceLabel}>Current Balance</Text>
            <Text style={[styles.balanceValue, { color: balanceColor }]}>{formatCurrency(party.balance)}</Text>
          </View>
          <View style={styles.dividerV} />
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={styles.balanceLabel}>Credit Limit</Text>
            <Text style={styles.creditValue}>{formatCurrency(party.creditLimit)}</Text>
          </View>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Contact Information</Text>
        <InfoRow icon="phone" label="Phone" value={party.phone} />
        <InfoRow icon="map-pin" label="Address" value={party.address} />
        <InfoRow icon="map" label="City" value={party.city} />
        {party.ntn && <InfoRow icon="file-text" label="NTN" value={party.ntn} />}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Bank Accounts ({party.bankAccounts.length})</Text>
        {party.bankAccounts.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="credit-card" size={32} color={Colors.gray300} />
            <Text style={styles.emptyText}>No bank accounts added</Text>
          </View>
        ) : (
          party.bankAccounts.map((account) => (
            <View key={account.id} style={styles.bankCard}>
              <View style={styles.bankIcon}>
                <Feather name="credit-card" size={18} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bankName}>{account.bankName}</Text>
                <Text style={styles.bankTitle}>{account.accountTitle}</Text>
                <Text style={styles.bankNum}>{account.accountNumber}</Text>
                {account.iban && <Text style={styles.bankIban}>IBAN: {account.iban}</Text>}
              </View>
            </View>
          ))
        )}
      </Card>

      <Pressable
        style={({ pressed }) => [styles.orderBtn, { opacity: pressed ? 0.85 : 1 }]}
        onPress={() => router.push("/(app)/orders/create" as any)}
      >
        <Feather name="shopping-bag" size={18} color={Colors.white} />
        <Text style={styles.orderBtnText}>Create Order for this Party</Text>
      </Pressable>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: keyof typeof Feather.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={15} color={Colors.gray400} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 16, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  partyHeader: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: Colors.white, fontSize: 24, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  partyName: { fontSize: 18, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  partySub: { fontSize: 13, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 3 },
  balanceBox: { flexDirection: "row", backgroundColor: Colors.gray50, borderRadius: 12, padding: 14 },
  balanceLabel: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginBottom: 4 },
  balanceValue: { fontSize: 20, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  creditValue: { fontSize: 16, fontWeight: "600", color: Colors.gray700, fontFamily: "Poppins_600SemiBold" },
  dividerV: { width: 1, backgroundColor: Colors.gray200, marginHorizontal: 12 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 14 },
  infoRow: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 12 },
  infoLabel: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  infoValue: { fontSize: 14, color: Colors.gray800, fontFamily: "Poppins_500Medium" },
  empty: { alignItems: "center", padding: 24, gap: 8 },
  emptyText: { fontSize: 13, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  bankCard: { flexDirection: "row", gap: 12, borderTopWidth: 1, borderTopColor: Colors.gray100, paddingTop: 12, marginTop: 4 },
  bankIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: Colors.gray100, alignItems: "center", justifyContent: "center" },
  bankName: { fontSize: 13, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  bankTitle: { fontSize: 12, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  bankNum: { fontSize: 12, color: Colors.gray600, fontFamily: "Poppins_500Medium", marginTop: 2 },
  bankIban: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  orderBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: Colors.accent, paddingVertical: 14, borderRadius: 12 },
  orderBtnText: { color: Colors.white, fontSize: 15, fontWeight: "700", fontFamily: "Poppins_700Bold" },
});
