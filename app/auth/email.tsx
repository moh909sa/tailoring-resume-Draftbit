import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { router } from "expo-router";
import { AppScreen } from "@/components/layout/AppScreen";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { SignInForm } from "@/components/cv/SignInForm";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

export default function EmailSignInScreen() {
  function close() {
    router.replace("/auth");
  }

  return (
    <AppScreen>
      <ScreenHeader title="Continue with email" action={
        <Button variant="ghost" onPress={close} accessibilityLabel="Back to sign-in options"><Text>Back</Text></Button>
      } />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-12 pt-3">
          <SignInForm onClose={close} />
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}
