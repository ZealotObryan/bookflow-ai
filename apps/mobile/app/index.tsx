import { Redirect } from "expo-router";
import { LoadingScreen } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";

export default function Index() {
  const { loading, user, businesses, activeBusiness } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Redirect href="/sign-in" />;
  if (businesses.length === 0) return <Redirect href="/create-business" />;
  if (businesses.length > 1 && !activeBusiness) return <Redirect href="/business-select" />;
  return <Redirect href="/(tabs)" />;
}
