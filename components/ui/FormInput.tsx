import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, Pressable, TextInputProps, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import Colors from "@/constants/colors";

interface Props extends TextInputProps {
  label: string;
  error?: string;
  containerStyle?: ViewStyle;
  icon?: keyof typeof Feather.glyphMap;
}

export function FormInput({ label, error, containerStyle, icon, secureTextEntry, ...props }: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);

  const isPassword = secureTextEntry;

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, focused && styles.inputRowFocused, !!error && styles.inputRowError]}>
        {icon && <Feather name={icon} size={18} color={focused ? Colors.accent : Colors.gray400} style={styles.inputIcon} />}
        <TextInput
          {...props}
          style={styles.input}
          secureTextEntry={isPassword ? !showPassword : false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={Colors.gray400}
        />
        {isPassword && (
          <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
            <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={Colors.gray400} />
          </Pressable>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.gray700,
    fontFamily: "Poppins_600SemiBold",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.gray50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  inputRowFocused: {
    borderColor: Colors.accent,
    backgroundColor: Colors.white,
  },
  inputRowError: {
    borderColor: Colors.danger,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Colors.gray900,
    fontFamily: "Poppins_400Regular",
    paddingVertical: 12,
  },
  eyeBtn: {
    padding: 4,
  },
  error: {
    fontSize: 12,
    color: Colors.danger,
    fontFamily: "Poppins_400Regular",
  },
});
