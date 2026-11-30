import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/src/auth/AuthProvider";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" backgroundColor="#F5F7F4" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F5F7F4" } }} />
    </AuthProvider>
  );
}
