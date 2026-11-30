import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { AppScreen, Field, Heading, InlineMessage, PrimaryButton } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import { colors } from "@/src/theme";

export default function SignInScreen() {
  const { signIn, user, businesses, activeBusiness } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    if (businesses.length === 0) return <Redirect href="/create-business" />;
    if (businesses.length > 1 && !activeBusiness) return <Redirect href="/business-select" />;
    return <Redirect href="/(tabs)" />;
  }

  async function submit() {
    setError("");
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppScreen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.wrap}>
        <View style={styles.brand}>
          <View style={styles.mark}><Text style={styles.markText}>B</Text></View>
          <Text style={styles.brandName}>BookFlow AI</Text>
          <Text style={styles.tagline}>Your business, beautifully organised.</Text>
        </View>
        <Heading title="Welcome back" subtitle="Sign in to manage your bookings and customers." />
        {error ? <InlineMessage>{error}</InlineMessage> : null}
        <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" placeholder="Enter your password" onSubmitEditing={submit} returnKeyType="go" />
        <PrimaryButton title="Sign in" onPress={submit} loading={busy} disabled={!email.trim() || !password} />
        <Text style={styles.footnote}>Your account must have a verified email address. New account registration and recovery are available through the BookFlow AI website.</Text>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", gap: 18, paddingVertical: 24 },
  brand: { alignItems: "center", gap: 7, marginBottom: 24 },
  mark: { width: 58, height: 58, borderRadius: 19, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center", marginBottom: 5 },
  markText: { color: "#FFFFFF", fontSize: 30, fontWeight: "900" },
  brandName: { color: colors.forest, fontSize: 23, fontWeight: "900", letterSpacing: -0.6 },
  tagline: { color: colors.textMuted, fontSize: 13 },
  footnote: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: "center", paddingHorizontal: 8 },
});
