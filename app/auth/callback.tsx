import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppScreen } from "@/components/layout/AppScreen";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Notice } from "@/components/cv/Notice";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { completeSocialSignIn, socialRedirectUrl, socialSignInMessage } from "@/lib/auth/socialSignIn";

export default function SocialCallbackScreen() {
  const params = useLocalSearchParams<{ code?: string; error?: string }>();
  const [problem, setProblem] = useState<string | null>(null);
  const request = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let active = true;
    const url = new URL(socialRedirectUrl());
    if (params.code) url.searchParams.set("code", params.code);
    if (params.error) url.searchParams.set("error", params.error);
    // Remove the one-time code from browser history before exchanging it.
    if (Platform.OS === "web") {
      globalThis.window.history.replaceState(globalThis.window.history.state, "", url.pathname);
    }
    request.current ??= completeSocialSignIn(url.toString());
    void request.current.then(() => {
      if (active) router.replace("/");
    }, error => {
      if (active) setProblem(socialSignInMessage(error));
    });
    return () => { active = false; };
  }, [params.code, params.error]);

  return (
    <AppScreen>
      <ScreenHeader title="Signing in" />
      <View className="gap-4 px-5 pt-3">
        {problem ? <>
          <Notice tone="error" message={problem} />
          <Button onPress={() => router.replace("/auth")}><Text>Back to sign in</Text></Button>
        </> : <View className="flex-row items-center gap-3" accessibilityLiveRegion="polite">
          <ActivityIndicator /><Text className="text-body text-foreground">Completing sign-in…</Text>
        </View>}
      </View>
    </AppScreen>
  );
}
