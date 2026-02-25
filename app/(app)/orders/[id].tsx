import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Order, formatCurrency, formatDate } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import Colors from "@/constants/colors";

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      MockAPI.orders.getById(id).then(setOrder).finally(() => setLoading(false));
    }
  }, [id]);

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.accent} size="large" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Order not found</Text>
      </View>
    );
  }

  const canEdit = order.status === "pending";

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: bottomInset + 20 }} showsVerticalScrollIndicator={false}>
      <Card style={styles.headerCard}>
        <View style={styles.orderHeaderRow}>
          <View>
            <Text style={styles.orderNum}>{order.orderNumber}</Text>
            <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
          </View>
          <StatusBadge status={order.status} />
        </View>

        <View style={styles.divider} />

        <View style={styles.partyRow}>
          <Feather name="users" size={16} color={Colors.gray400} />
          <View>
            <Text style={styles.partyLabel}>Party</Text>
            <Text style={styles.partyName}>{order.partyName}</Text>
          </View>
        </View>

        {order.notes && (
          <View style={[styles.partyRow, { marginTop: 10 }]}>
            <Feather name="file-text" size={16} color={Colors.gray400} />
            <View>
              <Text style={styles.partyLabel}>Notes</Text>
              <Text style={styles.notesText}>{order.notes}</Text>
            </View>
          </View>
        )}
      </Card>

      <Text style={styles.sectionTitle}>Order Items</Text>
      {order.items.map((item) => (
        <Card key={item.id} style={styles.itemCard}>
          <View style={styles.itemRow}>
            <View style={styles.itemMain}>
              <Text style={styles.itemName}>{item.productName}</Text>
              <Text style={styles.itemSku}>{item.sku}</Text>
            </View>
            <Text style={styles.itemTotal}>{formatCurrency(item.total)}</Text>
          </View>
          <View style={styles.itemDetails}>
            <Text style={styles.itemDetail}>Qty: {item.quantity}</Text>
            <Text style={styles.itemDetail}>Price: {formatCurrency(item.unitPrice)}</Text>
            {item.discount > 0 && <Text style={[styles.itemDetail, { color: Colors.danger }]}>Disc: -{formatCurrency(item.discount)}</Text>}
          </View>
        </Card>
      ))}

      <Card style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>Order Summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryValue}>{formatCurrency(order.subtotal)}</Text>
        </View>
        {order.discount > 0 && (
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: Colors.danger }]}>Discount</Text>
            <Text style={[styles.summaryValue, { color: Colors.danger }]}>-{formatCurrency(order.discount)}</Text>
          </View>
        )}
        {order.tax > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tax</Text>
            <Text style={styles.summaryValue}>{formatCurrency(order.tax)}</Text>
          </View>
        )}
        <View style={styles.totalDivider} />
        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatCurrency(order.total)}</Text>
        </View>
      </Card>

      {canEdit && (
        <Pressable
          style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.85 : 1 }]}
          onPress={() => Alert.alert("Edit Order", "Edit functionality will be enabled with real API integration.")}
        >
          <Feather name="edit-2" size={18} color={Colors.white} />
          <Text style={styles.editBtnText}>Edit Order</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 16, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  headerCard: { marginBottom: 16 },
  orderHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  orderNum: { fontSize: 17, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  orderDate: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 3 },
  divider: { height: 1, backgroundColor: Colors.gray100, marginBottom: 14 },
  partyRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  partyLabel: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  partyName: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  notesText: { fontSize: 13, color: Colors.gray600, fontFamily: "Poppins_400Regular" },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 10 },
  itemCard: { marginBottom: 8 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 },
  itemMain: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  itemSku: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  itemTotal: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  itemDetails: { flexDirection: "row", gap: 14 },
  itemDetail: { fontSize: 12, color: Colors.gray500, fontFamily: "Poppins_400Regular" },
  summaryCard: { marginTop: 8, marginBottom: 16 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  summaryLabel: { fontSize: 14, color: Colors.gray600, fontFamily: "Poppins_400Regular" },
  summaryValue: { fontSize: 14, color: Colors.gray900, fontFamily: "Poppins_500Medium" },
  totalDivider: { height: 1, backgroundColor: Colors.gray200, marginVertical: 10 },
  totalLabel: { fontSize: 16, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  totalValue: { fontSize: 17, fontWeight: "700", color: Colors.primary, fontFamily: "Poppins_700Bold" },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: 12,
  },
  editBtnText: { color: Colors.white, fontSize: 16, fontWeight: "700", fontFamily: "Poppins_700Bold" },
});
