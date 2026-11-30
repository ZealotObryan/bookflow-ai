import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Redirect, router, useFocusEffect } from "expo-router";
import { AppScreen, Card, Heading, InlineMessage, LoadingScreen, StatusLabel, formatDate, formatMoney } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { Booking } from "@/src/auth/types";
import { colors } from "@/src/theme";

export default function BookingsScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [items, setItems] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      const result = await request<Booking[]>(`/businesses/${activeBusiness.id}/bookings?limit=100`);
      setItems(result.sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bookings could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const transition = useCallback(async (booking: Booking, action: "confirm" | "cancel") => {
    if (!activeBusiness) return;
    setBusyBookingId(booking.id);
    setActionError("");
    try {
      await request<Booking>(
        `/businesses/${activeBusiness.id}/bookings/${booking.id}/${action}`,
        { method: "POST" },
      );
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "The booking could not be updated.");
    } finally {
      setBusyBookingId(null);
    }
  }, [activeBusiness, request, load]);

  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Loading bookings…" />;

  return (
    <AppScreen>
      <View style={styles.header}>
        <Heading title="Bookings" subtitle={`Appointments for ${activeBusiness.name}`} />
        <Pressable onPress={() => router.push("/new-booking")} style={styles.newButton}>
          <Text style={styles.newButtonText}>+ New booking</Text>
        </Pressable>
      </View>
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {actionError ? <InlineMessage>{actionError}</InlineMessage> : null}
      <View style={styles.summary}><Text style={styles.summaryText}>{items.length} bookings retrieved from your account</Text><Text onPress={load} style={styles.refresh}>Refresh</Text></View>
      {items.length === 0 ? (
        <Card><Text style={styles.emptyTitle}>Your bookings will appear here</Text><Text style={styles.emptyText}>This list uses your live BookFlow business records. There are no bookings to show yet.</Text></Card>
      ) : items.map((booking) => (
        <Card key={booking.id}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.customer}>{booking.customer_name || booking.booking_reference}</Text>
              <Text style={styles.date}>{formatDate(booking.starts_at)}</Text>
            </View>
            <StatusLabel status={booking.status} />
          </View>
          <Text style={styles.services}>{booking.segments.map((segment) => segment.service_name).join(" · ")}</Text>
          <View style={styles.row}>
            <Text style={styles.reference}>{booking.booking_reference}</Text>
            <Text style={styles.amount}>{formatMoney(booking.total_amount, booking.currency)}</Text>
          </View>
          {booking.status === "held" || booking.status === "confirmed" ? (
            <View style={styles.actions}>
              {booking.status === "held" ? (
                <Pressable
                  disabled={busyBookingId === booking.id}
                  onPress={() => void transition(booking, "confirm")}
                  style={[styles.action, styles.confirmAction, busyBookingId === booking.id && styles.disabled]}
                >
                  <Text style={styles.confirmText}>{busyBookingId === booking.id ? "Updating…" : "Confirm booking"}</Text>
                </Pressable>
              ) : null}
              <Pressable
                disabled={busyBookingId === booking.id}
                onPress={() => Alert.alert(
                  "Cancel this booking?",
                  "The booking will be cancelled and its reserved time released.",
                  [
                    { text: "Keep booking", style: "cancel" },
                    { text: "Cancel booking", style: "destructive", onPress: () => void transition(booking, "cancel") },
                  ],
                )}
                style={[styles.action, styles.cancelAction, busyBookingId === booking.id && styles.disabled]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          ) : null}
        </Card>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 10 },
  newButton: { alignSelf: "flex-start", backgroundColor: colors.forest, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11 },
  newButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  summary: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryText: { color: colors.textMuted, fontSize: 12 },
  refresh: { color: colors.success, fontWeight: "800", fontSize: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  customer: { color: colors.text, fontSize: 15, fontWeight: "800" },
  date: { color: colors.textMuted, fontSize: 12 },
  services: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  reference: { color: colors.textMuted, fontSize: 10, fontWeight: "700" },
  amount: { color: colors.forest, fontSize: 14, fontWeight: "800" },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  emptyText: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: "row", gap: 9, marginTop: 3 },
  action: { minHeight: 38, borderRadius: 11, paddingHorizontal: 13, justifyContent: "center", alignItems: "center" },
  confirmAction: { backgroundColor: colors.forest },
  confirmText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  cancelAction: { backgroundColor: "#FBEAEA" },
  cancelText: { color: colors.danger, fontSize: 12, fontWeight: "800" },
  disabled: { opacity: 0.55 },
});
