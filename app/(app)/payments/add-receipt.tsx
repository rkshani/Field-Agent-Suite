import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  Pressable,
  FlatList,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Party } from "@/lib/mockApi";
import { FormInput } from "@/components/ui/FormInput";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

const PAYMENT_MODES = [
  { key: "cash", label: "Cash", icon: "dollar-sign" as const },
  { key: "cheque", label: "Cheque", icon: "file-text" as const },
  { key: "transfer", label: "Transfer", icon: "send" as const },
  { key: "cod", label: "COD", icon: "package" as const },
];

export default function AddReceiptScreen() {
  const insets = useSafeAreaInsets();
  const [parties, setParties] = useState<Party[]>([]);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPartyPicker, setShowPartyPicker] = useState(false);
  const [partySearch, setPartySearch] = useState("");
  const [errors, setErrors] = useState<{ party?: string; amount?: string }>({});

  useEffect(() => { MockAPI.parties.getAll().then(setParties); }, []);

  const filteredParties = parties.filter((p) => p.name.toLowerCase().includes(partySearch.toLowerCase()));

  const validate = () => {
    const e: typeof errors = {};
    if (!selectedParty) e.party = "Please select a party";
    if (!amount.trim() || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) e.amount = "Enter a valid amount";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await MockAPI.receipts.create({
        partyId: selectedParty!.id,
        partyName: selectedParty!.name,
        amount: parseFloat(amount),
        paymentMode: paymentMode as any,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Receipt added successfully!", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={90}>
        <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Card>
            <Text style={styles.cardTitle}>Select Party</Text>
            <Pressable style={[styles.picker, selectedParty && styles.pickerSelected, !!errors.party && styles.pickerError]} onPress={() => setShowPartyPicker(true)}>
              {selectedParty ? (
                <Text style={styles.pickerValue}>{selectedParty.name}</Text>
              ) : (
                <Text style={styles.pickerPlaceholder}>Tap to select party</Text>
              )}
              <Feather name="chevron-down" size={18} color={Colors.gray400} />
            </Pressable>
            {errors.party && <Text style={styles.errorText}>{errors.party}</Text>}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Amount</Text>
            <FormInput
              label="Amount (PKR) *"
              placeholder="Enter amount"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              icon="dollar-sign"
              error={errors.amount}
            />
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Payment Mode</Text>
            <View style={styles.modeGrid}>
              {PAYMENT_MODES.map((mode) => (
                <Pressable
                  key={mode.key}
                  style={[styles.modeBtn, paymentMode === mode.key && styles.modeBtnActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setPaymentMode(mode.key);
                  }}
                >
                  <Feather name={mode.icon} size={18} color={paymentMode === mode.key ? Colors.accent : Colors.gray400} />
                  <Text style={[styles.modeBtnText, paymentMode === mode.key && styles.modeBtnTextActive]}>{mode.label}</Text>
                </Pressable>
              ))}
            </View>
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Additional Details</Text>
            <View style={styles.fields}>
              <FormInput label="Reference Number" placeholder="Cheque/Transfer reference" value={reference} onChangeText={setReference} icon="hash" />
              <FormInput label="Notes (Optional)" placeholder="Add any notes..." value={notes} onChangeText={setNotes} icon="file-text" />
            </View>
          </Card>

          <PrimaryButton title="Add Receipt" onPress={handleSubmit} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showPartyPicker} animationType="slide" presentationStyle="formSheet">
        <View style={[styles.modal, { paddingTop: insets.top + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Party</Text>
            <Pressable onPress={() => setShowPartyPicker(false)}><Feather name="x" size={22} color={Colors.gray600} /></Pressable>
          </View>
          <View style={styles.modalSearch}>
            <Feather name="search" size={16} color={Colors.gray400} />
            <TextInput style={styles.modalSearchInput} placeholder="Search parties..." value={partySearch} onChangeText={setPartySearch} placeholderTextColor={Colors.gray400} />
          </View>
          <FlatList
            data={filteredParties}
            keyExtractor={(p) => p.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
            renderItem={({ item }) => (
              <Pressable style={styles.modalItem} onPress={() => { setSelectedParty(item); setShowPartyPicker(false); }}>
                <Text style={styles.modalItemTitle}>{item.name}</Text>
                <Text style={styles.modalItemSub}>{item.city} • Balance: {item.balance.toLocaleString()}</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 12 },
  picker: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1.5, borderColor: Colors.gray200, borderRadius: 12, padding: 14, backgroundColor: Colors.gray50 },
  pickerSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  pickerError: { borderColor: Colors.danger },
  pickerValue: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  pickerPlaceholder: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  errorText: { color: Colors.danger, fontSize: 12, fontFamily: "Poppins_400Regular", marginTop: 6 },
  modeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  modeBtn: { flex: 1, minWidth: "45%", flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.gray200, backgroundColor: Colors.gray50 },
  modeBtnActive: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  modeBtnText: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_500Medium" },
  modeBtnTextActive: { color: Colors.accent },
  fields: { gap: 14 },
  modal: { flex: 1, backgroundColor: Colors.white },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  modalSearch: { flexDirection: "row", alignItems: "center", gap: 10, margin: 16, backgroundColor: Colors.gray50, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  modalSearchInput: { flex: 1, fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_400Regular" },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  modalItemTitle: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  modalItemSub: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 3 },
});
