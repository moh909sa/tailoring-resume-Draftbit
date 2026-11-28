import { useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { AppScreen } from "@/components/layout/AppScreen";
import { Notice } from "@/components/cv/Notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { useAccountDeletion } from "@/lib/account/AccountDeletionProvider";
import { useAuth } from "@/lib/auth/AuthProvider";
import LucideIcon from "@/lib/icons/LucideIcon";

export default function DeleteAccountScreen() {
  const { session } = useAuth();
  const { start } = useAccountDeletion();
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  function back() { if (router.canGoBack()) router.back(); else router.replace("/(tabs)/account"); }
  async function confirm() {
    if (busy || confirmation !== "DELETE") return;
    setBusy(true); setError(null);
    try { await start(); } catch { setError("Couldn’t save your deletion request. Please try again."); setBusy(false); }
  }
  return <AppScreen>
    <View className="min-h-16 flex-row items-center gap-2 px-4 py-3">
      <Button accessibilityLabel="Go back" variant="ghost" size="icon" onPress={back} disabled={busy}><LucideIcon name="ChevronLeft" size={22} className="text-foreground" /></Button>
      <Text accessibilityRole="header" className="text-h2 min-w-0 flex-1 text-foreground">Delete account</Text>
    </View>
    <ScrollView automaticallyAdjustKeyboardInsets={Platform.OS === "ios"} keyboardShouldPersistTaps="handled" contentContainerClassName="gap-5 px-5 pb-10 pt-4">
      {session?.user ? <>
        <Text className="text-body text-foreground">{session.user.email}</Text>
        <Text className="text-body leading-6 text-muted-foreground">This permanently removes your account, original files, saved CVs, drafts and job details. Active processing will stop. This can’t be undone.</Text>
        <Text className="text-caption leading-5 text-muted-foreground">Deleting your account does not cancel an Apple subscription. Manage any subscription in iPhone Settings → your name → Subscriptions. Copies saved to Files and data already sent to AI providers follow their own retention rules.</Text>
        <View className="gap-2">
          <Text className="text-body text-foreground">Type DELETE to confirm</Text>
          <Input accessibilityLabel="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} autoCapitalize="characters" autoCorrect={false} editable={!busy} />
        </View>
        {error ? <Notice tone="error" message={error} /> : null}
        <Button variant="destructive" disabled={confirmation !== "DELETE" || busy} onPress={() => void confirm()}><Text>{busy ? "Starting deletion…" : "Delete my account"}</Text></Button>
        <Button variant="ghost" disabled={busy} onPress={back}><Text>Keep account</Text></Button>
      </> : <><Text className="text-body text-muted-foreground">Sign in to manage your account.</Text><Button onPress={() => router.replace("/(tabs)/account")}><Text>My Account</Text></Button></>}
    </ScrollView>
  </AppScreen>;
}
