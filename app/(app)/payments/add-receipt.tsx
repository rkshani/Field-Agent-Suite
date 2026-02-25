import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Pressable,
  FlatList,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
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
  { key: "cash", label: "Cash", icon: "dollar-sign" as const, color: Colors.accent, bg: Colors.accentLight },
  { key: "cheque", label: "Cheque", icon: "file-text" as const, color: Colors.info, bg: "#DBEAFE" },
  { key: "transfer", label: "Transfer", icon: "send" as const, color: Colors.purple, bg: "#EDE9FE" },
  { key: "cod", label: "COD", icon: "package" as const, color: Colors.warning, bg: "#FEF3C7" },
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

  useEffect(() => {
    MockAPI.parties.getAll().then(setParties);
  }, []);

  const filteredParties = parties.filter((p) =>
    p.name.toLowerCase().includes(partySearch.toLowerCase()) ||
    p.city.toLowerCase().includes(partySearch.toLowerCase())
  );

  const validate = () => {
    const e: typeof errors = {};
    if (!selectedParty) e.party = "Please select a party";
    if (!amount.trim() || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0)
      e.amount = "Enter a valid amount";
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
      Alert.alert("Success", "Receipt added successfully!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 24, gap: 14 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Card>
            <Text style={styles.cardTitle}>Select Party</Text>
            <Pressable
              style={[
                styles.picker,
                selectedParty && styles.pickerSelected,
                !!errors.party && styles.pickerError,
              ]}
              onPress={() => setShowPartyPicker(true)}
            >
              {selectedParty ? (
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerValue}>{selectedParty.name}</Text>
                  <Text style={styles.pickerSub}>{selectedParty.city} • {selectedParty.area}</Text>
                </View>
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
              placeholder="0"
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
              {PAYMENT_MODES.map((mode) => {
                const isActive = paymentMode === mode.key;
                return (
                  <Pressable
                    key={mode.key}
                    style={[
                      styles.modeBtn,
                      isActive && { borderColor: mode.color, backgroundColor: mode.bg },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setPaymentMode(mode.key);
                    }}
                  >
                    <Feather
                      name={mode.icon}
                      size={18}
                      color={isActive ? mode.color : Colors.gray400}
                    />
                    <Text
                      style={[
                        styles.modeBtnText,
                        isActive && { color: mode.color, fontFamily: "Poppins_600SemiBold" },
                      ]}
                    >
                      {mode.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Additional Details</Text>
            <View style={{ gap: 14 }}>
              <FormInput
                label="Reference Number"
                placeholder="Cheque / Transfer reference"
                value={reference}
                onChangeText={setReference}
                icon="hash"
              />
              <FormInput
                label="Notes (Optional)"
                placeholder="Add any notes..."
                value={notes}
                onChangeText={setNotes}
                icon="message-square"
              />
            </View>
          </Card>

          <PrimaryButton title="Add Receipt" onPress={handleSubmit} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showPartyPicker} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { paddingTop: insets.top + 16 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Party</Text>
            <Pressable onPress={() => setShowPartyPicker(false)} hitSlop={8}>
              <Feather name="x" size={22} color={Colors.gray600} />
            </Pressable>
          </View>
          <View style={styles.modalSearch}>
            <Feather name="search" size={16} color={Colors.gray400} />
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Search parties..."
              value={partySearch}
              onChangeText={setPartySearch}
              placeholderTextColor={Colors.gray400}
              autoFocus
            />
          </View>
          <FlatList
            data={filteredParties}
            keyExtractor={(p) => p.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 20 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.modalItem, { backgroundColor: pressed ? Colors.gray50 : Colors.white }]}
                onPress={() => {
                  setSelectedParty(item);
                  setShowPartyPicker(false);
                  setPartySearch("");
                }}
              >
                <View style={styles.modalItemAvatar}>
                  <Text style={styles.modalItemAvatarText}>{item.name[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalItemTitle}>{item.name}</Text>
                  <Text style={styles.modalItemSub}>{item.city} • {item.area}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={Colors.gray300} />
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
  picker: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    borderRadius: 12,
    padding: 14,
    backgroundColor: Colors.gray50,
  },
  pickerSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  pickerError: { borderColor: Colors.danger },
  pickerValue: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  pickerSub: { fontSize: 12, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  pickerPlaceholder: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  errorText: { color: Colors.danger, fontSize: 12, fontFamily: "Poppins_400Regular", marginTop: 6 },
  modeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  modeBtn: {
    width: "47%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    backgroundColor: Colors.gray50,
  },
  modeBtnText: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_500Medium" },
  modal: { flex: 1, backgroundColor: Colors.white },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  modalSearch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    margin: 14,
    backgroundColor: Colors.gray50,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  modalSearchInput: { flex: 1, fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_400Regular" },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  modalItemAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  modalItemAvatarText: { color: Colors.white, fontSize: 16, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  modalItemTitle: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  modalItemSub: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
});
