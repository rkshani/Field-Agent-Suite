import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MockAPI, Order, OrderItem, OrderStatus, formatDateTime } from "@/lib/mockApi";

const TCL_GREEN = "#0A6B3C";
const TCL_GREEN_LIGHT = "#E6F4ED";

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bg: string; icon: keyof typeof Feather.glyphMap }> = {
  outstanding: { label: "Outstanding", color: "#0A6B3C", bg: "#E6F4ED", icon: "clock" },
  processing: { label: "Processing", color: "#1D4ED8", bg: "#DBEAFE", icon: "loader" },
  partiallysupplied: { label: "Partial Supply", color: "#7C3AED", bg: "#EDE9FE", icon: "truck" },
  approved: { label: "Approved", color: "#059669", bg: "#D1FAE5", icon: "check-circle" },
  cancelled: { label: "Cancelled", color: "#DC2626", bg: "#FEE2E2", icon: "x-circle" },
};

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
        <ActivityIndicator color={TCL_GREEN} size="large" />
        <Text style={styles.loadingText}>Loading order...</Text>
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

  const gross = order.grossAmount || order.subtotal || 0;
  const disc = order.discountAmount || order.discount || 0;
  const net = order.netAmount || order.total || (gross - disc);
  const statusCfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.outstanding;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBoxRow}>
        <View style={[styles.topBox, { marginRight: 4 }]}>
          <Text style={styles.topBoxLabel}>DATE AND TIME :</Text>
          <Text style={styles.topBoxValue}>{formatDateTime(order.createdAt)}</Text>
        </View>
        <View style={[styles.topBox, { marginLeft: 4 }]}>
          <Text style={styles.topBoxLabel}>ID : {order.id}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
            <Feather name={statusCfg.icon} size={11} color={statusCfg.color} />
            <Text style={[styles.statusBadgeText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
          </View>
        </View>
      </View>

      <View style={styles.infoSection}>
        <InfoRow icon="user" label="Party Name" value={order.partyName.startsWith("Party #") ? order.partyId : order.partyName} />
        <InfoRow icon="package" label="Package" value={order.packageName || order.packageId || ""} />
        <InfoRow icon="map-pin" label="Delivery Point" value={order.storeName || order.deliveryPoint || ""} />
        <InfoRow icon="truck" label="Goods Agency" value={order.goodsAgencyName || ""} />
        <InfoRow icon="send" label="Delivery Party" value={order.deliveryParty && order.deliveryParty !== "0" ? order.deliveryParty : ""} />
        <InfoRow icon="file-text" label="Remarks" value={order.notes || ""} />
        <InfoRow icon="user-check" label="Order By" value={order.orderUser || ""} isLast />
      </View>

      <View style={styles.tableSection}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.tableHead, styles.tColCode]}>ITEM CODE</Text>
          <Text style={[styles.tableHead, styles.tColPrice]}>PRICE</Text>
          <Text style={[styles.tableHead, styles.tColQty]}>QTY</Text>
          <Text style={[styles.tableHead, styles.tColPct]}>%AGE</Text>
          <Text style={[styles.tableHead, styles.tColTotal]}>TOTAL</Text>
        </View>

        {order.items.length === 0 ? (
          <View style={styles.noItemsRow}>
            <Text style={styles.noItemsText}>No item details available</Text>
          </View>
        ) : (
          order.items.map((item, idx) => (
            <ItemRow key={item.id} item={item} isEven={idx % 2 === 0} />
          ))
        )}
      </View>

      <View style={styles.tableSection}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.tableHead, { flex: 1, textAlign: "center" }]}>Gross Amount</Text>
          <Text style={[styles.tableHead, { flex: 1, textAlign: "center" }]}>Discount</Text>
          <Text style={[styles.tableHead, { flex: 1, textAlign: "center" }]}>Net Amount</Text>
        </View>
        <View style={styles.summaryDataRow}>
          <Text style={[styles.summaryVal, { flex: 1 }]}>{gross.toFixed(1)}</Text>
          <Text style={[styles.summaryVal, { flex: 1, color: "#DC2626" }]}>
            {disc > 0 ? `-${disc.toFixed(1)}` : disc.toFixed(1)}
          </Text>
          <Text style={[styles.summaryVal, { flex: 1 }]}>{net.toFixed(1)}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value, isLast }: { icon: keyof typeof Feather.glyphMap; label: string; value: string; isLast?: boolean }) {
  return (
    <View style={[styles.infoRow, !isLast && styles.infoRowBorder]}>
      <View style={styles.infoLabelRow}>
        <Feather name={icon} size={13} color={TCL_GREEN} style={{ marginRight: 6 }} />
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={2}>{value || "—"}</Text>
    </View>
  );
}

function ItemRow({ item, isEven }: { item: OrderItem; isEven: boolean }) {
  return (
    <View style={[styles.itemRow, { backgroundColor: isEven ? TCL_GREEN_LIGHT : "#fff" }]}>
      <Text style={[styles.itemCell, styles.tColCode]}>{item.sku}</Text>
      <Text style={[styles.itemCell, styles.tColPrice]}>{item.unitPrice}</Text>
      <Text style={[styles.itemCell, styles.tColQty]}>{item.quantity}</Text>
      <Text style={[styles.itemCell, styles.tColPct]}>{item.discountPct ?? 0}</Text>
      <Text style={[styles.itemCell, styles.tColTotal]}>{item.total.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F5F5F5" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F5F5F5", gap: 12 },
  loadingText: { fontSize: 14, color: "#666", fontFamily: "Poppins_400Regular" },
  errorText: { fontSize: 15, color: "#999", fontFamily: "Poppins_400Regular" },

  topBoxRow: {
    flexDirection: "row",
    margin: 12,
    marginBottom: 8,
  },
  topBox: {
    flex: 1,
    backgroundColor: TCL_GREEN,
    borderRadius: 6,
    padding: 10,
    justifyContent: "center",
  },
  topBoxLabel: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
  },
  topBoxValue: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginTop: 6,
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
  },

  infoSection: {
    backgroundColor: "#fff",
    marginHorizontal: 12,
    marginBottom: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    overflow: "hidden",
  },
  infoRow: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#E8E8E8",
  },
  infoLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
    color: "#222",
  },
  infoValue: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: "#444",
    flex: 1,
    textAlign: "right",
  },

  tableSection: {
    marginHorizontal: 12,
    marginBottom: 10,
    borderRadius: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: TCL_GREEN,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: TCL_GREEN,
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  tableHead: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
    textAlign: "center",
  },

  tColCode: { flex: 2, textAlign: "center" },
  tColPrice: { flex: 1.5, textAlign: "center" },
  tColQty: { flex: 1, textAlign: "center" },
  tColPct: { flex: 1, textAlign: "center" },
  tColTotal: { flex: 1.5, textAlign: "center" },

  itemRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: "#C5E0D0",
  },
  itemCell: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: "#222",
    textAlign: "center",
  },

  noItemsRow: {
    backgroundColor: TCL_GREEN_LIGHT,
    paddingVertical: 18,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#C5E0D0",
  },
  noItemsText: {
    fontSize: 13,
    color: TCL_GREEN,
    fontFamily: "Poppins_400Regular",
  },

  summaryDataRow: {
    flexDirection: "row",
    backgroundColor: TCL_GREEN_LIGHT,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: "#C5E0D0",
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
    color: "#0A6B3C",
    textAlign: "center",
  },
});
