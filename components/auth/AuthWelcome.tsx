import { useRef, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "expo-router/react-navigation";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { Notice } from "@/components/cv/Notice";
import { useAuth } from "@/lib/auth/AuthProvider";
import { beginSocialSignIn, socialSignInMessage, type SocialProvider } from "@/lib/auth/socialSignIn";
import LucideIcon from "@/lib/icons/LucideIcon";
import { useTheme } from "@/theming/ThemeProvider";

// Explicit image dimensions also override RN Web's intrinsic asset dimensions.
const imageStyles = StyleSheet.create({
  mark: { width: 34.5, height: 34.5 },
  illustration: { width: "100%", height: "100%" },
  apple: { width: 21.5, height: 24.5 },
  google: { width: 24.5, height: 25.5 },
});

export function AuthWelcome() {
  const focused = useIsFocused();
  const { error } = useAuth();
  const { theme } = useTheme();
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const pending = useRef(false);

  async function continueWith(provider: SocialProvider) {
    if (pending.current) return;
    pending.current = true;
    setBusy(provider);
    setProblem(null);
    try {
      await beginSocialSignIn(provider);
    } catch (error) {
      setProblem(socialSignInMessage(error, provider));
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-auth-background">
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView className="flex-1" bounces={false} showsVerticalScrollIndicator={false}
        contentContainerClassName="grow">
        {/* Grow into the safe area height; minimum section gaps still allow scrolling. */}
        <View className="w-full max-w-[430px] grow justify-between self-center px-[15.5px]">
          <View className="mx-1 flex-row items-center gap-[7px]">
            <Image source={require("@/assets/auth/resume-mark.png")}
              accessible={false} style={imageStyles.mark} />
            <Text className="text-auth-brand shrink text-auth-foreground">AI Resume Tailoring</Text>
          </View>

          <View className="mt-[17px] aspect-[31/19] w-full">
            <Image source={require("@/assets/auth/resume-illustration.png")}
              accessible={false} resizeMode="contain" style={imageStyles.illustration} />
          </View>

          <View className="mx-1 mt-5 min-h-[110px] justify-center">
            <Text accessibilityRole="header" className="text-auth-heading text-center text-auth-foreground">
              Tailor your CV.
            </Text>
            <Text className="text-auth-body mt-[14px] text-center text-auth-muted">
              {"Match your experience to the job.\nReview every edit before saving."}
            </Text>
          </View>

          <View className="mt-[19px] gap-[9.5px]">
            <Button variant="outline" disabled={!!busy} onPress={() => void continueWith("apple")}
              accessibilityLabel="Continue with Apple" hitSlop={3} className="min-h-[39px] gap-[9px] rounded-[9px] border-auth-apple bg-auth-apple py-1.5 native:min-h-[39px] active:opacity-80 web:hover:bg-auth-apple">
              {busy === "apple" ? <ActivityIndicator color={theme.colors.authAppleForeground} /> :
                <Image source={require("@/assets/auth/apple.png")} accessible={false} style={imageStyles.apple} />}
              <Text className="text-auth-action text-auth-apple-foreground">Continue with Apple</Text>
            </Button>
            <Button variant="outline" disabled={!!busy} onPress={() => void continueWith("google")}
              accessibilityLabel="Continue with Google" hitSlop={3} className="min-h-[39px] gap-[9px] rounded-[9px] border-[0.5px] border-auth-provider-border bg-auth-background py-1.5 native:min-h-[39px] active:opacity-80 web:hover:bg-auth-surface">
              {busy === "google" ? <ActivityIndicator color={theme.colors.authForeground} /> :
                <Image source={require("@/assets/auth/google.png")} accessible={false} style={imageStyles.google} />}
              <Text className="text-auth-action text-auth-foreground">Continue with Google</Text>
            </Button>
            <Button variant="outline" disabled={!!busy} onPress={() => router.push("/auth/email")}
              accessibilityLabel="Continue with email" hitSlop={3} className="min-h-[39px] gap-[11px] rounded-[9px] border-[0.5px] border-auth-border bg-auth-surface py-1.5 native:min-h-[39px] active:opacity-80 web:hover:bg-auth-surface">
              <LucideIcon name="Mail" size={20} strokeWidth={1.8} className="text-auth-link" />
              <Text className="text-auth-action text-auth-link">Continue with email</Text>
            </Button>
          </View>

          {problem || error ? <View className="mt-3" accessibilityLiveRegion="polite">
            <Notice tone="error" message={problem || error || ""} />
          </View> : null}

          <View className="mt-1.5 flex-row flex-wrap items-center justify-center gap-[10px]">
            <Button variant="link" onPress={() => router.push("/legal/terms")}
              role="link" accessibilityRole="link" className="min-h-11 px-0 py-2">
              <Text className="text-auth-legal text-auth-link">Terms of Use</Text>
            </Button>
            <Text accessible={false} className="text-auth-legal text-auth-muted">•</Text>
            <Button variant="link" onPress={() => router.push("/legal/privacy")}
              role="link" accessibilityRole="link" className="min-h-11 px-0 py-2">
              <Text className="text-auth-legal text-auth-link">Privacy Policy</Text>
            </Button>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
