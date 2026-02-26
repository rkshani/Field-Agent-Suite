import React from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Colors from "@/constants/colors";

const SYNC_STEPS = [
  { key: "packageDetails", label: "Package Details" },
  { key: "packageDetails2", label: "Package Details 2" },
  { key: "packages", label: "Packages" },
  { key: "stores", label: "Stores" },
  { key: "goodsAgency", label: "Goods Agency" },
  { key: "parties", label: "Parties" },
  { key: "items", label: "Items" },
  { key: "storeReorder", label: "Store Reorder" },
  { key: "stockUpdate", label: "Stock Update" },
];

interface SyncDialogProps {
  visible: boolean;
  currentStep: number;
  totalSteps: number;
  currentLabel?: string;
}

export function SyncDialog({
  visible,
  currentStep,
  totalSteps,
  currentLabel,
}: SyncDialogProps) {
  const progress = totalSteps > 0 ? currentStep / totalSteps : 0;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Feather name="refresh-cw" size={28} color={Colors.white} />
          </View>

          <Text style={styles.title}>Syncing Data</Text>
          <Text style={styles.subtitle}>
            {currentLabel
              ? `Loading ${currentLabel}...`
              : "Preparing..."}
          </Text>

          <Text style={styles.stepCounter}>
            {currentStep}/{totalSteps}
          </Text>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>

          <View style={styles.stepList}>
            {SYNC_STEPS.map((step, index) => {
              const stepNum = index + 1;
              const isCompleted = stepNum < currentStep;
              const isCurrent = stepNum === currentStep;

              return (
                <View key={step.key} style={styles.stepRow}>
                  <View
                    style={[
                      styles.stepIcon,
                      isCompleted && styles.stepIconCompleted,
                      isCurrent && styles.stepIconCurrent,
                    ]}
                  >
                    {isCompleted ? (
                      <Feather name="check" size={12} color={Colors.white} />
                    ) : isCurrent ? (
                      <ActivityIndicator size="small" color={Colors.accent} />
                    ) : (
                      <Text style={styles.stepNum}>{stepNum}</Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      isCompleted && styles.stepLabelCompleted,
                      isCurrent && styles.stepLabelCurrent,
                    ]}
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 28,
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.gray900,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.gray500,
    textAlign: "center",
    marginBottom: 8,
  },
  stepCounter: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.accent,
    marginBottom: 12,
  },
  progressTrack: {
    width: "100%",
    height: 8,
    backgroundColor: Colors.gray200,
    borderRadius: 4,
    overflow: "hidden" as const,
    marginBottom: 20,
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.accent,
    borderRadius: 4,
  },
  stepList: {
    width: "100%",
    gap: 6,
  },
  stepRow: {
    flexDirection: "row" as const,
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  stepIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.gray200,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  stepIconCompleted: {
    backgroundColor: Colors.accent,
  },
  stepIconCurrent: {
    backgroundColor: Colors.accentLight,
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  stepNum: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: Colors.gray400,
  },
  stepLabel: {
    fontSize: 13,
    color: Colors.gray400,
  },
  stepLabelCompleted: {
    color: Colors.accent,
    fontWeight: "500" as const,
  },
  stepLabelCurrent: {
    color: Colors.gray900,
    fontWeight: "600" as const,
  },
});
