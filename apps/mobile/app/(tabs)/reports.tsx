import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { AppScreen, Card, Heading, InlineMessage, LoadingScreen, formatMoney } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { BusinessReport } from "@/src/auth/types";
import { colors } from "@/src/theme";

export default function ReportsScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [report, setReport] = useState<BusinessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      setReport(await request<BusinessReport>(`/businesses/${activeBusiness.id}/reports/overview?period=30d`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reports could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Preparing your report…" />;

  if (!report) return <AppScreen><Heading title="Reports" subtitle="Your business performance." />{error ? <InlineMessage>{error}</InlineMessage> : null}</AppScreen>;

  const metrics = [
    ["Total bookings", report.bookings_total.toString()],
    ["Confirmed", report.bookings_confirmed.toString()],
    ["On hold", report.bookings_held.toString()],
    ["Cancelled", report.bookings_cancelled.toString()],
    ["Confirmed booking value", formatMoney(report.confirmed_booking_value, report.currency)],
    ["Projects", report.project_count.toString()],
    ["Recorded project payments", formatMoney(report.project_amount_recorded_paid, report.currency)],
    ["Outstanding project value", formatMoney(report.project_outstanding_value, report.currency)],
  ];
  return (
    <AppScreen>
      <Heading title="Reports" subtitle="Your last 30 days of business activity." />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <View style={styles.grid}>
        {metrics.map(([label, value]) => (
          <Card key={label} style={styles.metric}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </Card>
        ))}
      </View>
      <Text style={styles.note}>Figures are retrieved from your business report API. Values are not estimates.</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: { width: "48%", flexGrow: 1, minWidth: 130, padding: 14 },
  label: { color: colors.textMuted, fontSize: 11, fontWeight: "700" },
  value: { color: colors.forest, fontSize: 19, fontWeight: "900", marginTop: 5 },
  note: { color: colors.textMuted, fontSize: 11, lineHeight: 17 },
});
