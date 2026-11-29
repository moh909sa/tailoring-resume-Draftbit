import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth/AuthProvider";

export default function Index() {
  const { session, loading } = useAuth();
  if (loading) return null;
  return <Redirect href={session ? "/(tabs)/home" : "/auth"} />;
}
