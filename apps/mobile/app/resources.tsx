import { useCallback, useState } from "react";
import { Redirect, useFocusEffect } from "expo-router";
import { Text, View, StyleSheet } from "react-native";
import { AppScreen, Card, Heading, InlineMessage, LoadingScreen, StatusLabel } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { BusinessResource } from "@/src/auth/types";
import { colors } from "@/src/theme";

export default function ResourcesScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [items, setItems] = useState<BusinessResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      setItems(await request<BusinessResource[]>(`/businesses/${activeBusiness.id}/resources`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Resources could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Loading resources…" />;
  return (
    <AppScreen>
      <Heading title="Resources" subtitle="Rooms, chairs and equipment used for appointments." />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {items.length === 0 ? (
        <Card><Text style={styles.name}>No resources configured</Text><Text style={styles.meta}>Add rooms, chairs or equipment through the BookFlow AI website.</Text></Card>
      ) : items.map((item) => (
        <Card key={item.id}>
          <View style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            <StatusLabel status={item.status} />
          </View>
          <Text style={styles.meta}>{item.resource_type.replaceAll("_", " ")} · Capacity {item.capacity}</Text>
          {item.description ? <Text style={styles.meta}>{item.description}</Text> : null}
        </Card>
      ))}
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  name: { color: colors.text, fontSize: 15, fontWeight: "800", flex: 1 },
  meta: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
});
