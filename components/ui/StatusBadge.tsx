import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Colors from "@/constants/colors";

type Status =
  | "outstanding"
  | "processing"
  | "partiallysupplied"
  | "approved"
  | "cancelled"
  | "paid"
  | "unpaid"
  | "partial"
  | "present"
  | "absent";

const STATUS_CONFIG: Record<Status, { label: string; color: string; bg: string }> = {
  outstanding: { label: "Outstanding", color: "#0A6B3C", bg: "#E6F4ED" },
  processing: { label: "Processing", color: Colors.info, bg: "#DBEAFE" },
  partiallysupplied: { label: "Partial Supply", color: Colors.purple, bg: "#EDE9FE" },
  approved: { label: "Approved", color: Colors.accent, bg: Colors.accentLight },
  cancelled: { label: "Cancelled", color: Colors.danger, bg: "#FEE2E2" },
  paid: { label: "Paid", color: Colors.accent, bg: Colors.accentLight },
  unpaid: { label: "Unpaid", color: Colors.danger, bg: "#FEE2E2" },
  partial: { label: "Partial", color: Colors.warning, bg: "#FEF3C7" },
  present: { label: "Present", color: Colors.accent, bg: Colors.accentLight },
  absent: { label: "Absent", color: Colors.danger, bg: "#FEE2E2" },
};

interface Props {
  status: Status;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: Props) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.outstanding;
  const isSmall = size === "sm";
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }, isSmall && styles.badgeSm]}>
      <Text style={[styles.text, { color: cfg.color }, isSmall && styles.textSm]}>
        {cfg.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  badgeSm: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
  },
  textSm: {
    fontSize: 11,
  },
});
