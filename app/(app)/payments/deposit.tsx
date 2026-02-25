import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  Text,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MockAPI } from "@/lib/mockApi";
import { FormInput } from "@/components/ui/FormInput";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

const BANKS = ["HBL", "MCB", "UBL", "Meezan Bank", "Allied Bank", "Bank Alfalah", "Habib Metro", "Faysal Bank"];

export default function DepositScreen() {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ bankName: "", amount: "", reference: "", depositDate: new Date().toISOString().split("T")[0] });
  const [errors, setErrors] = useState<Partial<typeof form>>({});

  const set = (key: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [key]: val }));

  const validate = () => {
    const e: Partial<typeof form> = {};
    if (!form.bankName.trim()) e.bankName = "Bank name is required";
    if (!form.amount.trim() || isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) e.amount = "Enter a valid amount";
    if (!form.reference.trim()) e.reference = "Reference number is required";
    if (!form.depositDate.trim()) e.depositDate = "Deposit date is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await MockAPI.deposits.create({
        bankName: form.bankName.trim(),
        amount: parseFloat(form.amount),
        reference: form.reference.trim(),
        depositDate: form.depositDate.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Deposit entry added!", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={90}>
      <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={styles.cardTitle}>Deposit Details</Text>
          <View style={styles.fields}>
            <FormInput label="Bank Name *" placeholder="Enter bank name" value={form.bankName} onChangeText={set("bankName")} error={errors.bankName} icon="home" />
            <FormInput label="Amount (PKR) *" placeholder="Enter deposit amount" value={form.amount} onChangeText={set("amount")} keyboardType="numeric" error={errors.amount} icon="dollar-sign" />
            <FormInput label="Reference Number *" placeholder="Bank deposit slip reference" value={form.reference} onChangeText={set("reference")} error={errors.reference} icon="hash" />
            <FormInput label="Deposit Date *" placeholder="YYYY-MM-DD" value={form.depositDate} onChangeText={set("depositDate")} error={errors.depositDate} icon="calendar" />
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Quick Bank Select</Text>
          <View style={styles.bankGrid}>
            {BANKS.map((bank) => (
              <View key={bank} style={{ width: "48%" }}>
                <View
                  style={[styles.bankChip, form.bankName === bank && styles.bankChipActive]}
                >
                  <Text
                    style={[styles.bankChipText, form.bankName === bank && styles.bankChipTextActive]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setForm((f) => ({ ...f, bankName: bank }));
                    }}
                  >
                    {bank}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </Card>

        <PrimaryButton title="Add Deposit Entry" onPress={handleSubmit} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 14 },
  fields: { gap: 14 },
  bankGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  bankChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.gray200, backgroundColor: Colors.gray50, alignItems: "center" },
  bankChipActive: { borderColor: Colors.info, backgroundColor: "#DBEAFE" },
  bankChipText: { fontSize: 13, color: Colors.gray600, fontFamily: "Poppins_500Medium" },
  bankChipTextActive: { color: Colors.info },
});
