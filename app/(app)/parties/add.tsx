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

export default function AddPartyScreen() {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "", area: "", ntn: "", creditLimit: "" });
  const [errors, setErrors] = useState<Partial<typeof form>>({});

  const set = (key: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [key]: val }));

  const validate = () => {
    const e: Partial<typeof form> = {};
    if (!form.name.trim()) e.name = "Party name is required";
    if (!form.phone.trim()) e.phone = "Phone is required";
    if (!form.address.trim()) e.address = "Address is required";
    if (!form.city.trim()) e.city = "City is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await MockAPI.parties.create({
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        area: form.area.trim(),
        ntn: form.ntn.trim() || undefined,
        creditLimit: parseInt(form.creditLimit) || 0,
        bankAccounts: [],
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Party added successfully!", [{ text: "OK", onPress: () => router.back() }]);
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
          <Text style={styles.cardTitle}>Basic Information</Text>
          <View style={styles.fields}>
            <FormInput label="Party Name *" placeholder="Enter party name" value={form.name} onChangeText={set("name")} error={errors.name} icon="user" />
            <FormInput label="Phone Number *" placeholder="03XXXXXXXXX" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" error={errors.phone} icon="phone" />
            <FormInput label="NTN (Optional)" placeholder="Enter NTN number" value={form.ntn} onChangeText={set("ntn")} icon="file-text" />
            <FormInput label="Credit Limit (PKR)" placeholder="0" value={form.creditLimit} onChangeText={set("creditLimit")} keyboardType="numeric" icon="credit-card" />
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Address</Text>
          <View style={styles.fields}>
            <FormInput label="Full Address *" placeholder="Shop/Plot/Building details" value={form.address} onChangeText={set("address")} error={errors.address} icon="map-pin" />
            <FormInput label="City *" placeholder="Enter city" value={form.city} onChangeText={set("city")} error={errors.city} icon="map" />
            <FormInput label="Area / Zone" placeholder="Enter area or zone" value={form.area} onChangeText={set("area")} icon="navigation" />
          </View>
        </Card>

        <PrimaryButton title="Add Party" onPress={handleSubmit} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 14 },
  fields: { gap: 14 },
});
