import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  Pressable,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { FormInput } from "@/components/ui/FormInput";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import Colors from "@/constants/colors";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!username.trim()) e.username = "Username is required";
    if (!password.trim()) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await login(username.trim(), password);
      router.replace("/(app)");
    } catch (err: any) {
      Alert.alert("Login Failed", err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={[Colors.primary, "#0D2045", "#112952"]} style={styles.gradient}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={0}>
        <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 30 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.logoSection}>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>TCL</Text>
            </View>
            <Text style={styles.appName}>Field Order App</Text>
            <Text style={styles.appSubtitle}>Sales & Distribution Management</Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.formHeader}>
              <Feather name="lock" size={22} color={Colors.accent} />
              <Text style={styles.formTitle}>Sign In</Text>
            </View>
            <Text style={styles.formSubtitle}>Enter your credentials to continue</Text>

            <View style={styles.fields}>
              <FormInput
                label="Username"
                placeholder="Enter username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                icon="user"
                error={errors.username}
              />
              <FormInput
                label="Password"
                placeholder="Enter password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                icon="key"
                error={errors.password}
              />
            </View>

            <PrimaryButton title="Sign In" onPress={handleLogin} loading={loading} style={{ marginTop: 8 }} />

            <View style={styles.hint}>
              <Feather name="info" size={13} color={Colors.gray400} />
              <Text style={styles.hintText}>Demo: username = ahmed, password = password123</Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>TCL Pakistan  |  Field Operations</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  logoSection: {
    alignItems: "center",
    marginBottom: 36,
    marginTop: 20,
  },
  logoBox: {
    width: 80,
    height: 80,
    backgroundColor: Colors.accent,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  logoText: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: "900",
    fontFamily: "Poppins_700Bold",
    letterSpacing: 2,
  },
  appName: {
    color: Colors.white,
    fontSize: 26,
    fontWeight: "700",
    fontFamily: "Poppins_700Bold",
  },
  appSubtitle: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 13,
    marginTop: 4,
    fontFamily: "Poppins_400Regular",
    letterSpacing: 0.5,
  },
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 4,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.gray900,
    fontFamily: "Poppins_700Bold",
  },
  formSubtitle: {
    color: Colors.gray400,
    fontSize: 14,
    marginBottom: 24,
    fontFamily: "Poppins_400Regular",
  },
  fields: { gap: 16, marginBottom: 20 },
  hint: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    marginTop: 14,
    padding: 10,
    backgroundColor: Colors.gray50,
    borderRadius: 8,
  },
  hintText: {
    fontSize: 11,
    color: Colors.gray400,
    fontFamily: "Poppins_400Regular",
    flex: 1,
  },
  footer: {
    alignItems: "center",
    marginTop: 32,
  },
  footerText: {
    color: "rgba(255,255,255,0.3)",
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
  },
});
