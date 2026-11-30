import { useState } from "react";
import { Redirect, router } from "expo-router";
import { Text, View, StyleSheet } from "react-native";
import { AppScreen, Field, Heading, InlineMessage, PrimaryButton } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import { colors } from "@/src/theme";

const types = [
  ["salon", "Salon"], ["nail_tech", "Nail technician"], ["barber", "Barber"],
  ["designer_tailor", "Designer / tailor"], ["event_planner", "Event planner"],
  ["photographer", "Photographer"], ["fitness_wellness", "Fitness / wellness"],
  ["consultant", "Consultant"], ["other", "Other"],
] as const;

export default function CreateBusinessScreen() {
  const { user, businesses, createBusiness } = useAuth();
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("salon");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!user) return <Redirect href="/sign-in" />;
  if (businesses.length > 0) return <Redirect href="/(tabs)" />;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await createBusiness({
        name: name.trim(),
        business_type: type,
        workflow_mode: "both",
        whatsapp_priority: "important",
      });
      router.replace("/(tabs)");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Business setup failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppScreen>
      <Heading title="Set up your business" subtitle="Create the workspace you'll use to manage your bookings." />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <Field label="Business name" value={name} onChangeText={setName} placeholder="e.g. Mphatso Beauty Studio" />
      <Text style={styles.label}>What kind of business do you run?</Text>
      <View style={styles.choices}>
        {types.map(([value, label]) => (
          <Text key={value} onPress={() => setType(value)} style={[styles.choice, type === value && styles.choiceActive]}>{label}</Text>
        ))}
      </View>
      <PrimaryButton title="Create business" onPress={submit} loading={busy} disabled={name.trim().length < 2} />
      <InlineMessage tone="info">Business creation requires a verified email address. Your business will be created in the existing BookFlow account.</InlineMessage>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.text, fontWeight: "700", fontSize: 13 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  choice: { borderWidth: 1, borderColor: colors.border, color: colors.textMuted, backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 13, paddingVertical: 10, overflow: "hidden" },
  choiceActive: { backgroundColor: colors.forest, borderColor: colors.forest, color: "#FFFFFF", fontWeight: "700" },
});
