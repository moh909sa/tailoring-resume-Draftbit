import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { AppSheet } from "@/components/layout/AppSheet";
import { SignInForm } from "@/components/cv/SignInForm";
import LucideIcon from "@/lib/icons/LucideIcon";

export function AccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <AppSheet visible={visible} onClose={onClose}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="flex-row justify-end border-b border-border px-5 py-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close sign-in"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-card active:bg-secondary"
          >
            <LucideIcon name="X" size={20} className="text-foreground" />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-8 pt-4">
          {visible ? <SignInForm onClose={onClose} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </AppSheet>
  );
}
