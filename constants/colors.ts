const BRAND = {
  primary: "#0A1628",
  accent: "#10B981",
  accentLight: "#D1FAE5",
  danger: "#EF4444",
  warning: "#F59E0B",
  info: "#3B82F6",
  purple: "#8B5CF6",
};

const NEUTRAL = {
  white: "#FFFFFF",
  gray50: "#F9FAFB",
  gray100: "#F3F4F6",
  gray200: "#E5E7EB",
  gray300: "#D1D5DB",
  gray400: "#9CA3AF",
  gray500: "#6B7280",
  gray600: "#4B5563",
  gray700: "#374151",
  gray800: "#1F2937",
  gray900: "#111827",
};

export default {
  primary: BRAND.primary,
  accent: BRAND.accent,
  accentLight: BRAND.accentLight,
  danger: BRAND.danger,
  warning: BRAND.warning,
  info: BRAND.info,
  purple: BRAND.purple,
  ...NEUTRAL,
  light: {
    text: NEUTRAL.gray900,
    background: NEUTRAL.gray50,
    tint: BRAND.accent,
    tabIconDefault: NEUTRAL.gray400,
    tabIconSelected: BRAND.accent,
  },
  orderStatus: {
    pending: "#F59E0B",
    processing: "#3B82F6",
    dispatched: "#8B5CF6",
    delivered: "#10B981",
    cancelled: "#EF4444",
  },
  paymentStatus: {
    paid: "#10B981",
    unpaid: "#EF4444",
    partial: "#F59E0B",
  },
};
