import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MockAPI, User } from "@/lib/mockApi";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  showOTP: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyOTP: (otp: string) => Promise<boolean>;
  dismissOTP: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_KEY = "tcl_auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showOTP, setShowOTP] = useState(false);

  useEffect(() => {
    const loadAuth = async () => {
      try {
        const stored = await AsyncStorage.getItem(AUTH_KEY);
        if (stored) {
          const { user: u, token: t } = JSON.parse(stored);
          setUser(u);
          setToken(t);
          setShowOTP(true);
        }
      } catch (_) {
      } finally {
        setIsLoading(false);
      }
    };
    loadAuth();
  }, []);

  const login = async (username: string, password: string) => {
    const { user: u, token: t } = await MockAPI.auth.login(username, password);
    setUser(u);
    setToken(t);
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify({ user: u, token: t }));
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    setShowOTP(false);
    await AsyncStorage.removeItem(AUTH_KEY);
  };

  const verifyOTP = async (otp: string) => {
    const valid = await MockAPI.auth.verifyOTP(otp);
    if (valid) setShowOTP(false);
    return valid;
  };

  const dismissOTP = () => setShowOTP(false);

  const value = useMemo(
    () => ({ user, token, isLoading, isAuthenticated: !!user, showOTP, login, logout, verifyOTP, dismissOTP }),
    [user, token, isLoading, showOTP]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
