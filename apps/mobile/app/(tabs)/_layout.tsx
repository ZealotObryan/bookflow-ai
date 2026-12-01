import { Tabs } from "expo-router";
import { colors } from "@/src/theme";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700", marginBottom: 4 },
        tabBarStyle: {
          height: 66,
          paddingTop: 8,
          paddingBottom: 7,
          borderTopColor: colors.border,
          backgroundColor: "#FFFFFF",
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarLabel: "Home" }} />
      <Tabs.Screen name="bookings" options={{ title: "Bookings", tabBarLabel: "Bookings" }} />
      <Tabs.Screen name="customers" options={{ title: "Customers", tabBarLabel: "Customers" }} />
      <Tabs.Screen name="reports" options={{ title: "Reports", tabBarLabel: "Reports" }} />
      <Tabs.Screen name="account" options={{ title: "More", tabBarLabel: "More" }} />
    </Tabs>
  );
}
