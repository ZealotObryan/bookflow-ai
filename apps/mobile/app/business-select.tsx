import { Redirect, router } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { AppScreen, Card, Heading } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import { colors } from "@/src/theme";

export default function BusinessSelectScreen() {
  const { user, businesses, activeBusiness, setActiveBusiness } = useAuth();
  if (!user) return <Redirect href="/sign-in" />;
  if (businesses.length <= 1) return <Redirect href={businesses.length === 0 ? "/create-business" : "/(tabs)"} />;
  return (
    <AppScreen>
      <Heading title="Choose a business" subtitle="Select the workspace you want to manage." />
      {businesses.map((business) => (
        <Pressable key={business.id} onPress={() => {
          setActiveBusiness(business);
          router.replace("/(tabs)");
        }}>
          <Card style={activeBusiness?.id === business.id ? styles.selected : undefined}>
            <Text style={styles.name}>{business.name}</Text>
            <Text style={styles.meta}>{business.business_type.replaceAll("_", " ")} · {business.role}</Text>
            <Text style={styles.choose}>Open workspace →</Text>
          </Card>
        </Pressable>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  selected: { borderColor: colors.forest, borderWidth: 2 },
  name: { color: colors.text, fontSize: 17, fontWeight: "800" },
  meta: { color: colors.textMuted, fontSize: 13, textTransform: "capitalize" },
  choose: { color: colors.forest, fontWeight: "700", marginTop: 4 },
});
