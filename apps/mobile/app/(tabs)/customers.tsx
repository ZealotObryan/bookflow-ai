import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { AppScreen, Card, Heading, InlineMessage, LoadingScreen } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { Customer } from "@/src/auth/types";
import { colors } from "@/src/theme";

export default function CustomersScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [items, setItems] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      setItems(await request<Customer[]>(`/businesses/${activeBusiness.id}/customers`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Customers could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Loading customers…" />;

  return (
    <AppScreen>
      <Heading title="Customers" subtitle="People connected to your business." />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <Text style={styles.count}>{items.length} customers</Text>
      {items.length === 0 ? (
        <Card><Text style={styles.name}>No customers yet</Text><Text style={styles.meta}>Customers added through BookFlow AI will appear here.</Text></Card>
      ) : items.map((customer) => (
        <Card key={customer.id} style={styles.card}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{customer.display_name.charAt(0).toUpperCase()}</Text></View>
          <View style={styles.details}>
            <Text style={styles.name}>{customer.display_name}</Text>
            <Text style={styles.meta}>{customer.phone_e164 || customer.email || "No contact details"}</Text>
            <Text style={styles.meta}>{customer.visits} completed visits</Text>
          </View>
        </Card>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  count: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  card: { flexDirection: "row", alignItems: "center", gap: 13 },
  avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.forestSoft, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.forest, fontSize: 17, fontWeight: "900" },
  details: { flex: 1, gap: 4 },
  name: { color: colors.text, fontSize: 15, fontWeight: "800" },
  meta: { color: colors.textMuted, fontSize: 12 },
});
