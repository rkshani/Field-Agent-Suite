import React, { useContext, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useMasterData } from "@/context/MasterDataContext";
import { SyncDialog } from "@/components/SyncDialog";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { DrawerContext } from "./_layout";

const TCL_GREEN = "#0A6B3C";

const CARDS: {
  key: string;
  icon: keyof typeof Feather.glyphMap;
  label: string;
  route: string | null;
}[] = [
  { key: "orders", icon: "file-text", label: "Orders", route: "/(app)/orders/" },
  { key: "parties", icon: "users", label: "Party", route: null },
  { key: "payments", icon: "credit-card", label: "Payment", route: null },
  { key: "ledger", icon: "book-open", label: "Ledger", route: null },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isReady, isSyncing, syncProgress, syncErrors } = useMasterData();
  const { openDrawer } = useContext(DrawerContext);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const shownErrorsRef = useRef(false);

  useEffect(() => {
    if (isReady && syncErrors.length > 0 && !shownErrorsRef.current) {
      shownErrorsRef.current = true;
      Alert.alert(
        "Sync Warning",
        `Sync completed with ${syncErrors.length} issue(s). Some features may not work correctly.\n\n${syncErrors.slice(0, 3).join("\n")}`,
        [{ text: "OK" }]
      );
    }
  }, [isReady, syncErrors]);

  const handleCardPress = (card: (typeof CARDS)[number]) => {
    if (!isReady || isSyncing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (card.route) {
      router.push(card.route as any);
    }
  };

  const cardDisabled = !isReady || isSyncing;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable onPress={openDrawer} style={styles.menuBtn} hitSlop={10}>
          <Feather name="menu" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>TCL Field Orders</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.welcome}>
          Welcome, {user?.name || "User"}
        </Text>

        {isSyncing && (
          <View style={styles.syncBanner}>
            <Feather name="refresh-cw" size={14} color={TCL_GREEN} />
            <Text style={styles.syncBannerText}>
              Syncing data... Please wait
            </Text>
          </View>
        )}

        <View style={styles.cardGrid}>
          {CARDS.map((card) => {
            const noRoute = !card.route;
            const disabled = cardDisabled || noRoute;
            return (
              <Pressable
                key={card.key}
                style={({ pressed }) => [
                  styles.card,
                  disabled && styles.cardDisabled,
                  pressed && !disabled && styles.cardPressed,
                ]}
                onPress={() => handleCardPress(card)}
              >
                <View style={[styles.cardIcon, disabled && styles.cardIconDisabled]}>
                  <Feather
                    name={card.icon}
                    size={28}
                    color={disabled ? Colors.gray400 : TCL_GREEN}
                  />
                </View>
                <Text style={[styles.cardLabel, disabled && styles.cardLabelDisabled]}>
                  {card.label}
                </Text>
                {noRoute && !isSyncing && (
                  <Text style={styles.comingSoon}>Coming Soon</Text>
                )}
                {isSyncing && !noRoute && (
                  <Text style={styles.comingSoon}>Syncing...</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <SyncDialog
        visible={isSyncing}
        currentStep={syncProgress?.step ?? 0}
        totalSteps={syncProgress?.total ?? 9}
        currentLabel={syncProgress?.label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  header: {
    backgroundColor: TCL_GREEN,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  menuBtn: { padding: 4 },
  headerTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
    flex: 1,
    textAlign: "center",
  },
  content: {
    padding: 20,
  },
  welcome: {
    fontSize: 18,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
    color: Colors.gray800,
    marginBottom: 24,
  },
  syncBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#E6F4ED",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  syncBannerText: {
    fontSize: 13,
    fontWeight: "500",
    color: TCL_GREEN,
  },
  cardGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  card: {
    width: "47%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: TCL_GREEN,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  cardDisabled: {
    borderColor: Colors.gray200,
    opacity: 0.5,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#E6F4ED",
    alignItems: "center",
    justifyContent: "center",
  },
  cardIconDisabled: {
    backgroundColor: Colors.gray100,
  },
  cardLabel: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
    color: Colors.gray800,
  },
  cardLabelDisabled: {
    color: Colors.gray400,
  },
  comingSoon: {
    fontSize: 10,
    color: Colors.gray400,
    fontWeight: "500",
    marginTop: -6,
  },
});
