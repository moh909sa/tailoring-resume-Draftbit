import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";

export function ScreenHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View className="min-h-16 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-3">
      <Text accessibilityRole="header" className="text-h2 min-w-0 shrink text-foreground">
        {title}
      </Text>
      {action}
    </View>
  );
}
