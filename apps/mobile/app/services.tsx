import { useCallback, useState } from "react";
import { Redirect, useFocusEffect } from "expo-router";
import { Text, View, StyleSheet } from "react-native";
import { AppScreen, Card, Heading, InlineMessage, LoadingScreen, formatMoney, StatusLabel } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { Service } from "@/src/auth/types";
import { colors } from "@/src/theme";

export default function ServicesScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [items, setItems] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      setItems(await request<Service[]>(`/businesses/${activeBusiness.id}/services`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Services could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Loading services…" />;
  return (
    <AppScreen>
      <Heading title="Services" subtitle={`Services offered by ${activeBusiness.name}`} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {items.length === 0 ? (
        <Card><Text style={styles.name}>No services configured</Text><Text style={styles.meta}>Add services through the BookFlow AI website. They will appear here automatically.</Text></Card>
      ) : items.map((item) => (
        <Card key={item.id}>
          <View style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            <StatusLabel status={item.status} />
          </View>
          <Text style={styles.meta}>{item.duration_minutes} minutes · {item.requires_employee ? "Team member required" : "No team member required"}</Text>
          {item.description ? <Text style={styles.meta}>{item.description}</Text> : null}
          <Text style={styles.price}>{formatMoney(item.price_amount, activeBusiness.currency)}</Text>
        </Card>
      ))}
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  name: { color: colors.text, fontSize: 15, fontWeight: "800", flex: 1 },
  meta: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  price: { color: colors.forest, fontSize: 15, fontWeight: "900" },
});
