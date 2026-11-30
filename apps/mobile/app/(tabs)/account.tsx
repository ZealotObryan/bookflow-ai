import { router, Redirect } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppScreen, Card, Heading, InlineMessage, PrimaryButton } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import { colors } from "@/src/theme";

export default function AccountScreen() {
  const { user, activeBusiness, businesses, setActiveBusiness, signOut } = useAuth();
  if (!user) return <Redirect href="/sign-in" />;

  async function logout() {
    await signOut();
    router.replace("/sign-in");
  }

  return (
    <AppScreen>
      <Heading title="More" subtitle="Your account and business settings." />
      <Card>
        <Text style={styles.name}>{user.full_name}</Text>
        <Text style={styles.meta}>{user.email}</Text>
        <InlineMessage tone="success">Email verified</InlineMessage>
      </Card>
      <Heading title="Current business" />
      <Card>
        <Text style={styles.name}>{activeBusiness?.name || "No business selected"}</Text>
        <Text style={styles.meta}>{activeBusiness?.role || "Select a workspace"}</Text>
      </Card>
      <Heading title="Business management" subtitle="Open your live business records." />
      <View style={styles.managementGrid}>
        <Pressable onPress={() => router.push("/services")} style={styles.managementItem}>
          <Text style={styles.managementTitle}>Services</Text>
          <Text style={styles.managementMeta}>Pricing and durations →</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/team")} style={styles.managementItem}>
          <Text style={styles.managementTitle}>Team</Text>
          <Text style={styles.managementMeta}>Employees and availability →</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/resources")} style={styles.managementItem}>
          <Text style={styles.managementTitle}>Resources</Text>
          <Text style={styles.managementMeta}>Rooms and equipment →</Text>
        </Pressable>
      </View>
      {businesses.length > 1 ? (
        <>
          <Heading title="Switch business" subtitle="Choose another workspace you belong to." />
          {businesses.filter((item) => item.id !== activeBusiness?.id).map((business) => (
            <Pressable key={business.id} onPress={() => {
              setActiveBusiness(business);
              router.replace("/(tabs)");
            }}>
              <Card><Text style={styles.name}>{business.name}</Text><Text style={styles.switch}>Switch to this business →</Text></Card>
            </Pressable>
          ))}
        </>
      ) : null}
      <Card>
        <Text style={styles.name}>BookFlow AI</Text>
        <Text style={styles.meta}>Native mobile preview · Version 0.1.0</Text>
        <Text style={styles.meta}>More business settings and team management will be added in upcoming development stages.</Text>
      </Card>
      <PrimaryButton title="Sign out" onPress={logout} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  name: { color: colors.text, fontSize: 16, fontWeight: "800" },
  meta: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  switch: { color: colors.success, fontWeight: "800", marginTop: 5 },
  managementGrid: { gap: 10 },
  managementItem: { backgroundColor: "#FFFFFF", borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 15, gap: 5 },
  managementTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  managementMeta: { color: colors.textMuted, fontSize: 12 },
});
