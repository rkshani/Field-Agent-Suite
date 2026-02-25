import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  FlatList,
  Modal,
  TextInput,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Party, formatCurrency } from "@/lib/mockApi";
import { FormInput } from "@/components/ui/FormInput";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Card } from "@/components/ui/Card";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

interface CartItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export default function CreateOrderScreen() {
  const insets = useSafeAreaInsets();
  const [parties, setParties] = useState<Party[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPartyPicker, setShowPartyPicker] = useState(false);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [partySearch, setPartySearch] = useState("");
  const [productSearch, setProductSearch] = useState("");

  useEffect(() => {
    Promise.all([MockAPI.parties.getAll(), MockAPI.products.getAll()]).then(([p, pr]) => {
      setParties(p);
      setProducts(pr);
    });
  }, []);

  const filteredParties = parties.filter((p) =>
    p.name.toLowerCase().includes(partySearch.toLowerCase())
  );
  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.sku.toLowerCase().includes(productSearch.toLowerCase())
  );

  const addProduct = (product: any) => {
    setShowProductPicker(false);
    const existing = cart.findIndex((c) => c.productId === product.id);
    if (existing >= 0) {
      const updated = [...cart];
      updated[existing].quantity += 1;
      setCart(updated);
    } else {
      setCart((prev) => [
        ...prev,
        { productId: product.id, productName: product.name, sku: product.sku, quantity: 1, unitPrice: product.price, discount: 0 },
      ]);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const updateQty = (idx: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((_, i) => i !== idx));
    } else {
      const updated = [...cart];
      updated[idx].quantity = qty;
      setCart(updated);
    }
  };

  const updateDiscount = (idx: number, discount: number) => {
    const updated = [...cart];
    updated[idx].discount = isNaN(discount) ? 0 : discount;
    setCart(updated);
  };

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const totalDiscount = cart.reduce((s, i) => s + i.discount, 0);
  const total = subtotal - totalDiscount;

  const handleSubmit = async () => {
    if (!selectedParty) return Alert.alert("Error", "Please select a party");
    if (cart.length === 0) return Alert.alert("Error", "Please add at least one product");
    setLoading(true);
    try {
      const orderItems = cart.map((c, idx) => ({
        id: `oi-new-${idx}`,
        productId: c.productId,
        productName: c.productName,
        sku: c.sku,
        quantity: c.quantity,
        unitPrice: c.unitPrice,
        discount: c.discount,
        total: c.unitPrice * c.quantity - c.discount,
      }));
      await MockAPI.orders.create({
        partyId: selectedParty.id,
        partyName: selectedParty.name,
        status: "outstanding",
        items: orderItems,
        grossAmount: subtotal,
        discountAmount: totalDiscount,
        netAmount: total,
        subtotal,
        discount: totalDiscount,
        tax: 0,
        total,
        notes,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Order created successfully!", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={styles.cardTitle}>Select Party</Text>
          <Pressable
            style={[styles.picker, selectedParty && styles.pickerSelected]}
            onPress={() => setShowPartyPicker(true)}
          >
            {selectedParty ? (
              <View>
                <Text style={styles.pickerValue}>{selectedParty.name}</Text>
                <Text style={styles.pickerSub}>{selectedParty.city} • Bal: {formatCurrency(selectedParty.balance)}</Text>
              </View>
            ) : (
              <Text style={styles.pickerPlaceholder}>Tap to select party</Text>
            )}
            <Feather name="chevron-down" size={18} color={Colors.gray400} />
          </Pressable>
        </Card>

        <Card>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Products ({cart.length})</Text>
            <Pressable style={styles.addBtn} onPress={() => setShowProductPicker(true)}>
              <Feather name="plus" size={16} color={Colors.white} />
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>

          {cart.length === 0 && (
            <View style={styles.emptyCart}>
              <Feather name="shopping-cart" size={32} color={Colors.gray300} />
              <Text style={styles.emptyCartText}>No products added yet</Text>
            </View>
          )}

          {cart.map((item, idx) => (
            <View key={idx} style={styles.cartItem}>
              <View style={styles.cartItemHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cartItemName}>{item.productName}</Text>
                  <Text style={styles.cartItemSku}>{item.sku} • {formatCurrency(item.unitPrice)}/unit</Text>
                </View>
                <Pressable onPress={() => updateQty(idx, 0)}>
                  <Feather name="trash-2" size={16} color={Colors.danger} />
                </Pressable>
              </View>
              <View style={styles.cartItemControls}>
                <View style={styles.qtyControl}>
                  <Pressable style={styles.qtyBtn} onPress={() => updateQty(idx, item.quantity - 1)}>
                    <Feather name="minus" size={14} color={Colors.gray700} />
                  </Pressable>
                  <Text style={styles.qtyText}>{item.quantity}</Text>
                  <Pressable style={styles.qtyBtn} onPress={() => updateQty(idx, item.quantity + 1)}>
                    <Feather name="plus" size={14} color={Colors.gray700} />
                  </Pressable>
                </View>
                <View style={styles.discountInput}>
                  <Text style={styles.discountLabel}>Disc.</Text>
                  <TextInput
                    style={styles.discountField}
                    value={item.discount > 0 ? String(item.discount) : ""}
                    onChangeText={(t) => updateDiscount(idx, parseInt(t) || 0)}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={Colors.gray400}
                  />
                </View>
                <Text style={styles.cartItemTotal}>{formatCurrency(item.unitPrice * item.quantity - item.discount)}</Text>
              </View>
            </View>
          ))}
        </Card>

        {cart.length > 0 && (
          <Card>
            <Text style={styles.cardTitle}>Summary</Text>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text style={styles.summaryValue}>{formatCurrency(subtotal)}</Text></View>
            {totalDiscount > 0 && <View style={styles.summaryRow}><Text style={[styles.summaryLabel, { color: Colors.danger }]}>Discount</Text><Text style={[styles.summaryValue, { color: Colors.danger }]}>-{formatCurrency(totalDiscount)}</Text></View>}
            <View style={[styles.summaryRow, styles.totalRow]}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>{formatCurrency(total)}</Text></View>
          </Card>
        )}

        <Card>
          <Text style={styles.cardTitle}>Notes (Optional)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Add order notes..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            placeholderTextColor={Colors.gray400}
          />
        </Card>

        <PrimaryButton title="Place Order" onPress={handleSubmit} loading={loading} />
      </ScrollView>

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
                <Text style={styles.modalItemSub}>{item.city} • {item.area}</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>

      <Modal visible={showProductPicker} animationType="slide" presentationStyle="formSheet">
        <View style={[styles.modal, { paddingTop: insets.top + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Product</Text>
            <Pressable onPress={() => setShowProductPicker(false)}><Feather name="x" size={22} color={Colors.gray600} /></Pressable>
          </View>
          <View style={styles.modalSearch}>
            <Feather name="search" size={16} color={Colors.gray400} />
            <TextInput style={styles.modalSearchInput} placeholder="Search products..." value={productSearch} onChangeText={setProductSearch} placeholderTextColor={Colors.gray400} />
          </View>
          <FlatList
            data={filteredProducts}
            keyExtractor={(p) => p.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
            renderItem={({ item }) => (
              <Pressable style={styles.modalItem} onPress={() => addProduct(item)}>
                <Text style={styles.modalItemTitle}>{item.name}</Text>
                <Text style={styles.modalItemSub}>{item.sku} • {formatCurrency(item.price)}</Text>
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
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 12 },
  picker: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1.5, borderColor: Colors.gray200, borderRadius: 12, padding: 14, backgroundColor: Colors.gray50 },
  pickerSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  pickerValue: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  pickerSub: { fontSize: 12, color: Colors.gray500, fontFamily: "Poppins_400Regular", marginTop: 2 },
  pickerPlaceholder: { fontSize: 14, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.accent, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: Colors.white, fontSize: 13, fontWeight: "600", fontFamily: "Poppins_600SemiBold" },
  emptyCart: { alignItems: "center", padding: 24, gap: 8 },
  emptyCartText: { fontSize: 13, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  cartItem: { borderTopWidth: 1, borderTopColor: Colors.gray100, paddingTop: 12, marginTop: 8 },
  cartItemHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 8 },
  cartItemName: { fontSize: 13, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  cartItemSku: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  cartItemControls: { flexDirection: "row", alignItems: "center", gap: 12 },
  qtyControl: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.gray100, borderRadius: 8 },
  qtyBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  qtyText: { width: 28, textAlign: "center", fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  discountInput: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  discountLabel: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  discountField: { flex: 1, borderWidth: 1, borderColor: Colors.gray200, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 13, color: Colors.gray900, fontFamily: "Poppins_400Regular" },
  cartItemTotal: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  summaryLabel: { fontSize: 13, color: Colors.gray500, fontFamily: "Poppins_400Regular" },
  summaryValue: { fontSize: 13, color: Colors.gray900, fontFamily: "Poppins_500Medium" },
  totalRow: { borderTopWidth: 1, borderTopColor: Colors.gray200, paddingTop: 8, marginTop: 4 },
  totalLabel: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  totalValue: { fontSize: 16, fontWeight: "700", color: Colors.primary, fontFamily: "Poppins_700Bold" },
  notesInput: { borderWidth: 1.5, borderColor: Colors.gray200, borderRadius: 12, padding: 12, minHeight: 80, textAlignVertical: "top", fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_400Regular", backgroundColor: Colors.gray50 },
  modal: { flex: 1, backgroundColor: Colors.white },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  modalSearch: { flexDirection: "row", alignItems: "center", gap: 10, margin: 16, backgroundColor: Colors.gray50, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  modalSearchInput: { flex: 1, fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_400Regular" },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  modalItemTitle: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  modalItemSub: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 3 },
});
