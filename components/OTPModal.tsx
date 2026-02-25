import React, { useState, useRef } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

export function OTPModal() {
  const insets = useSafeAreaInsets();
  const { verifyOTP, dismissOTP } = useAuth();
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const inputs = useRef<(TextInput | null)[]>([]);

  const handleChange = (text: string, idx: number) => {
    const newOtp = [...otp];
    newOtp[idx] = text.slice(-1);
    setOtp(newOtp);
    if (text && idx < 3) inputs.current[idx + 1]?.focus();
    if (!text && idx > 0) inputs.current[idx - 1]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < 4) return;
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const valid = await verifyOTP(code);
      if (!valid) {
        Alert.alert("Invalid OTP", "The OTP you entered is incorrect. Try 1234.");
        setOtp(["", "", "", ""]);
        inputs.current[0]?.focus();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal transparent animationType="fade" visible statusBarTranslucent>
      <View style={[styles.overlay, { paddingTop: insets.top }]}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Feather name="shield" size={28} color={Colors.accent} />
          </View>
          <Text style={styles.title}>OTP Verification</Text>
          <Text style={styles.subtitle}>Enter the 4-digit OTP sent to your phone</Text>

          <View style={styles.otpRow}>
            {otp.map((digit, idx) => (
              <TextInput
                key={idx}
                ref={(r) => (inputs.current[idx] = r)}
                style={[styles.otpBox, digit && styles.otpBoxFilled]}
                value={digit}
                onChangeText={(t) => handleChange(t, idx)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
              />
            ))}
          </View>

          <Pressable
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={handleVerify}
            disabled={loading || otp.join("").length < 4}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.btnText}>Verify OTP</Text>
            )}
          </Pressable>

          <Pressable onPress={dismissOTP} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip for now</Text>
          </Pressable>

          <View style={styles.hint}>
            <Feather name="info" size={12} color={Colors.gray400} />
            <Text style={styles.hintText}>Demo OTP: 1234</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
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
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.accentLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.gray900,
    fontFamily: "Poppins_700Bold",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.gray400,
    textAlign: "center",
    fontFamily: "Poppins_400Regular",
    marginBottom: 28,
  },
  otpRow: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 28,
  },
  otpBox: {
    width: 56,
    height: 60,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.gray200,
    backgroundColor: Colors.gray50,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
    color: Colors.gray900,
  },
  otpBoxFilled: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentLight,
  },
  btn: {
    width: "100%",
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  btnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
  },
  skipBtn: { marginBottom: 14 },
  skipText: {
    fontSize: 13,
    color: Colors.gray400,
    fontFamily: "Poppins_400Regular",
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  hintText: {
    fontSize: 11,
    color: Colors.gray400,
    fontFamily: "Poppins_400Regular",
  },
});
