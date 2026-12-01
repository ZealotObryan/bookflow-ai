import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, Redirect, useFocusEffect } from "expo-router";
import { AppScreen, Card, Heading, InlineMessage, LoadingScreen, formatDate, formatMoney, StatusLabel } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { Booking, BusinessReport } from "@/src/auth/types";
import { colors } from "@/src/theme";

export default function HomeScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [report, setReport] = useState<BusinessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      const [items, summary] = await Promise.all([
        request<Booking[]>(`/businesses/${activeBusiness.id}/bookings?limit=50`),
        request<BusinessReport>(`/businesses/${activeBusiness.id}/reports/overview?period=7d`),
      ]);
      setBookings(items);
      setReport(summary);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your business overview.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));
  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Loading your business…" />;

  const now = Date.now();
  const upcoming = bookings
    .filter((item) => ["held", "confirmed", "in_progress"].includes(item.status) && new Date(item.starts_at).getTime() >= now)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
    .slice(0, 4);

  return (
    <AppScreen>
      <View style={styles.top}>
        <View>
          <Text style={styles.eyebrow}>BOOKFLOW AI</Text>
          <Heading title={`Hello, ${user.full_name.split(" ")[0]}`} subtitle={activeBusiness.name} />
        </View>
        <Pressable onPress={() => router.push("/(tabs)/account")} style={styles.avatar}>
          <Text style={styles.avatarText}>{user.full_name.charAt(0).toUpperCase()}</Text>
        </Pressable>
      </View>

      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <Pressable onPress={() => router.push("/new-booking")} style={styles.createButton}>
        <Text style={styles.createButtonText}>＋ Create a booking</Text>
      </Pressable>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text style={styles.statLabel}>Bookings · 7 days</Text>
          <Text style={styles.statValue}>{report?.bookings_total ?? "—"}</Text>
          <Text style={styles.statHint}>All booking statuses</Text>
        </Card>
        <Card style={styles.stat}>
          <Text style={styles.statLabel}>Confirmed value</Text>
          <Text style={styles.statValueSmall}>{report ? formatMoney(report.confirmed_booking_value, report.currency) : "—"}</Text>
          <Text style={styles.statHint}>Last 7 days</Text>
        </Card>
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Upcoming appointments</Text>
        <Text onPress={() => router.push("/(tabs)/bookings")} style={styles.link}>View all</Text>
      </View>
      {upcoming.length === 0 ? (
        <Card>
          <Text style={styles.emptyTitle}>No upcoming appointments</Text>
          <Text style={styles.emptyText}>New bookings will appear here when customers book with your business.</Text>
        </Card>
      ) : upcoming.map((booking) => (
        <Card key={booking.id} style={styles.booking}>
          <View style={styles.bookingTop}>
            <Text style={styles.bookingName}>{booking.customer_name || booking.booking_reference}</Text>
            <StatusLabel status={booking.status} />
          </View>
          <Text style={styles.bookingDate}>{formatDate(booking.starts_at)}</Text>
          <Text style={styles.bookingService}>{booking.segments.map((segment) => segment.service_name).join(" · ")}</Text>
          <Text style={styles.bookingAmount}>{formatMoney(booking.total_amount, booking.currency)}</Text>
        </Card>
      ))}
      <Pressable onPress={load} style={styles.refresh}><Text style={styles.refreshText}>Refresh overview ↻</Text></Pressable>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  eyebrow: { color: colors.success, fontWeight: "900", fontSize: 10, letterSpacing: 1.6, marginBottom: 7 },
  avatar: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  createButton: { minHeight: 48, borderRadius: 14, backgroundColor: colors.forest, justifyContent: "center", alignItems: "center" },
  createButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, minWidth: 0, padding: 14 },
  statLabel: { color: colors.textMuted, fontSize: 11, fontWeight: "700" },
  statValue: { color: colors.forest, fontSize: 30, fontWeight: "900" },
  statValueSmall: { color: colors.forest, fontSize: 18, fontWeight: "900", marginTop: 5 },
  statHint: { color: colors.textMuted, fontSize: 10 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "800" },
  link: { color: colors.success, fontSize: 13, fontWeight: "800" },
  booking: { gap: 7 },
  bookingTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  bookingName: { color: colors.text, fontSize: 15, fontWeight: "800", flex: 1 },
  bookingDate: { color: colors.textMuted, fontSize: 13 },
  bookingService: { color: colors.textMuted, fontSize: 12 },
  bookingAmount: { color: colors.forest, fontSize: 14, fontWeight: "800" },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  emptyText: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  refresh: { alignItems: "center", paddingVertical: 8 },
  refreshText: { color: colors.success, fontWeight: "800" },
});
