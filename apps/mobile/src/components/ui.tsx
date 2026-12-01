import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radii } from "@/src/theme";

export function AppScreen({
  children,
  scroll = true,
  style,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
}) {
  return (
    <SafeAreaView style={[styles.safe, style]} edges={["top", "left", "right"]}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : <View style={styles.content}>{children}</View>}
    </SafeAreaView>
  );
}

export function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !disabled && !loading && styles.buttonPressed,
      ]}
    >
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{title}</Text>}
    </Pressable>
  );
}

export function InlineMessage({ children, tone = "error" }: {
  children: React.ReactNode;
  tone?: "error" | "success" | "info";
}) {
  const toneStyle = tone === "success" ? styles.success : tone === "info" ? styles.info : styles.error;
  return <Text style={[styles.message, toneStyle]}>{children}</Text>;
}

export function LoadingScreen({ label = "Loading BookFlow AI…" }: { label?: string }) {
  return (
    <SafeAreaView style={styles.loading}>
      <View style={styles.brandMark}><Text style={styles.brandMarkText}>B</Text></View>
      <ActivityIndicator color={colors.forest} size="large" />
      <Text style={styles.subtitle}>{label}</Text>
    </SafeAreaView>
  );
}

export function formatMoney(value: number | string, currency = "MWK") {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat("en-MW", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function StatusLabel({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const label = normalized.replaceAll("_", " ");
  const background = normalized === "confirmed" || normalized === "completed"
    ? "#E2F2E8"
    : normalized === "held" || normalized === "in_progress"
      ? "#FFF1D9"
      : "#F1E8E8";
  const color = normalized === "confirmed" || normalized === "completed"
    ? colors.success
    : normalized === "held" || normalized === "in_progress"
      ? colors.warning
      : colors.danger;
  return (
    <View style={[styles.status, { backgroundColor: background }]}>
      <Text style={[styles.statusText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32, gap: 18 },
  heading: { gap: 6, marginBottom: 4 },
  title: { color: colors.text, fontSize: 27, fontWeight: "800", letterSpacing: -0.7 },
  subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 17,
    gap: 10,
  },
  fieldWrap: { gap: 7 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700" },
  input: {
    minHeight: 52,
    paddingHorizontal: 15,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  button: {
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.control,
    backgroundColor: colors.forest,
    paddingHorizontal: 18,
  },
  buttonDisabled: { opacity: 0.55 },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  message: { fontSize: 13, lineHeight: 19, padding: 12, borderRadius: 12, overflow: "hidden" },
  error: { backgroundColor: "#FBEAEA", color: colors.danger },
  success: { backgroundColor: "#E2F2E8", color: colors.success },
  info: { backgroundColor: colors.forestSoft, color: colors.forest },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 18, backgroundColor: colors.background },
  brandMark: { width: 58, height: 58, borderRadius: 19, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#FFFFFF", fontSize: 30, fontWeight: "900" },
  status: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  statusText: { fontSize: 11, fontWeight: "800", textTransform: "capitalize" },
});
