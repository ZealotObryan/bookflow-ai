import { useCallback, useState } from "react";
import { Redirect, useFocusEffect } from "expo-router";
import { Text, View, StyleSheet } from "react-native";
import { AppScreen, Card, Heading, InlineMessage, LoadingScreen, StatusLabel } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { TeamMember } from "@/src/auth/types";
import { colors } from "@/src/theme";

export default function TeamScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [items, setItems] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      setItems(await request<TeamMember[]>(`/businesses/${activeBusiness.id}/team`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Team members could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Loading your team…" />;
  return (
    <AppScreen>
      <Heading title="Team" subtitle={`People working with ${activeBusiness.name}`} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {items.length === 0 ? (
        <Card><Text style={styles.name}>No team members configured</Text><Text style={styles.meta}>Add employees through the BookFlow AI website to manage them here.</Text></Card>
      ) : items.map((item) => (
        <Card key={item.id} style={styles.card}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{item.display_name.charAt(0).toUpperCase()}</Text></View>
          <View style={styles.details}>
            <Text style={styles.name}>{item.display_name}</Text>
            <Text style={styles.meta}>{item.email || item.phone_e164 || "No contact details"}</Text>
            {item.employee_code ? <Text style={styles.meta}>ID: {item.employee_code}</Text> : null}
          </View>
          <StatusLabel status={item.status} />
        </Card>
      ))}
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.forestSoft, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.forest, fontSize: 17, fontWeight: "900" },
  details: { flex: 1, gap: 4 },
  name: { color: colors.text, fontSize: 15, fontWeight: "800" },
  meta: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
});
