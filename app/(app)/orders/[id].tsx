import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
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
        <Feather name="alert-circle" size={48} color={Colors.gray300} />
        <Text style={styles.errorText}>Order not found</Text>
      </View>
    );
  }

  const canEdit = order.status === "pending";

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 24 }}
      showsVerticalScrollIndicator={false}
    >
      <Card style={{ marginBottom: 12 }}>
        <View style={styles.orderHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderNum}>{order.orderNumber}</Text>
            <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
          </View>
          <StatusBadge status={order.status} />
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={[styles.infoIcon, { backgroundColor: "#EDE9FE" }]}>
            <Feather name="users" size={15} color={Colors.purple} />
          </View>
          <View>
            <Text style={styles.infoLabel}>Party</Text>
            <Text style={styles.infoValue}>{order.partyName}</Text>
          </View>
        </View>

        {!!order.deliveryPoint && (
          <View style={[styles.infoRow, { marginTop: 10 }]}>
            <View style={[styles.infoIcon, { backgroundColor: "#FEF3C7" }]}>
              <Feather name="truck" size={15} color={Colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Delivery Point</Text>
              <Text style={styles.infoValue}>{order.deliveryPoint}</Text>
            </View>
          </View>
        )}

        {order.notes && order.notes.trim() !== "" && (
          <View style={[styles.infoRow, { marginTop: 10 }]}>
            <View style={[styles.infoIcon, { backgroundColor: Colors.gray100 }]}>
              <Feather name="file-text" size={15} color={Colors.gray500} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Notes</Text>
              <Text style={styles.notesText}>{order.notes}</Text>
            </View>
          </View>
        )}
      </Card>

      <Text style={styles.sectionTitle}>Order Items</Text>
      {order.items.length === 0 && (
        <Card style={{ marginBottom: 8 }}>
          <View style={{ alignItems: "center", paddingVertical: 18, gap: 8 }}>
            <Feather name="package" size={32} color={Colors.gray300} />
            <Text style={{ fontSize: 13, color: Colors.gray400, fontFamily: "Poppins_400Regular" }}>
              Item details not available yet
            </Text>
          </View>
        </Card>
      )}
      {order.items.map((item, idx) => (
        <Card key={item.id} style={styles.itemCard}>
          <View style={styles.itemRow}>
            <View style={styles.itemNum}>
              <Text style={styles.itemNumText}>{idx + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.productName}</Text>
              <Text style={styles.itemSku}>{item.sku}</Text>
            </View>
            <Text style={styles.itemTotal}>{formatCurrency(item.total)}</Text>
          </View>
          <View style={styles.itemMeta}>
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>Qty: {item.quantity}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{formatCurrency(item.unitPrice)}/unit</Text>
            </View>
            {item.discount > 0 && (
              <View style={[styles.metaChip, { backgroundColor: "#FEE2E2" }]}>
                <Text style={[styles.metaChipText, { color: Colors.danger }]}>
                  -disc {formatCurrency(item.discount)}
                </Text>
              </View>
            )}
          </View>
        </Card>
      ))}

      <Card style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>Summary</Text>
        <SummaryRow label="Subtotal" value={formatCurrency(order.subtotal)} />
        {order.discount > 0 && (
          <SummaryRow label="Discount" value={`-${formatCurrency(order.discount)}`} valueColor={Colors.danger} />
        )}
        {order.tax > 0 && <SummaryRow label="Tax" value={formatCurrency(order.tax)} />}
        <View style={styles.totalDivider} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalValue}>{formatCurrency(order.total)}</Text>
        </View>
      </Card>

      {canEdit && (
        <Pressable
          style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.85 : 1 }]}
          onPress={() =>
            Alert.alert(
              "Edit Order",
              "Order editing will be enabled once real API is integrated.",
              [{ text: "OK" }]
            )
          }
        >
          <Feather name="edit-2" size={17} color={Colors.white} />
          <Text style={styles.editBtnText}>Edit Order</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function SummaryRow({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, valueColor ? { color: valueColor } : {}]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorText: { fontSize: 16, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  orderHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  orderNum: { fontSize: 17, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  orderDate: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 4 },
  divider: { height: 1, backgroundColor: Colors.gray100, marginBottom: 14 },
  infoRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  infoIcon: { width: 34, height: 34, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  infoLabel: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  infoValue: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  notesText: { fontSize: 13, color: Colors.gray600, fontFamily: "Poppins_400Regular" },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 10 },
  itemCard: { marginBottom: 8 },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  itemNum: { width: 28, height: 28, borderRadius: 8, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  itemNumText: { color: Colors.white, fontSize: 13, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  itemName: { fontSize: 14, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  itemSku: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  itemTotal: { fontSize: 14, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  itemMeta: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  metaChip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6, backgroundColor: Colors.gray100 },
  metaChipText: { fontSize: 12, color: Colors.gray600, fontFamily: "Poppins_500Medium" },
  summaryCard: { marginTop: 4, marginBottom: 14 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  summaryLabel: { fontSize: 14, color: Colors.gray500, fontFamily: "Poppins_400Regular" },
  summaryValue: { fontSize: 14, color: Colors.gray800, fontFamily: "Poppins_500Medium" },
  totalDivider: { height: 1, backgroundColor: Colors.gray200, marginVertical: 10 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel: { fontSize: 16, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  totalValue: { fontSize: 18, fontWeight: "700", color: Colors.primary, fontFamily: "Poppins_700Bold" },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 15,
    borderRadius: 14,
    marginBottom: 8,
  },
  editBtnText: { color: Colors.white, fontSize: 16, fontWeight: "700", fontFamily: "Poppins_700Bold" },
});
