import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import LucideIcon, { type IconName } from "@/lib/icons/LucideIcon";

export function DocumentEmptyState({
  title,
  description,
  icon = "FileText",
  action,
}: {
  title: string;
  description: string;
  icon?: IconName;
  action?: ReactNode;
}) {
  return (
    <View className="items-center rounded-2xl border border-border bg-card px-5 py-9">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl border border-border bg-background">
        <LucideIcon name={icon} size={26} strokeWidth={1.6} className="text-foreground" />
      </View>
      <Text className="text-h3 text-center tracking-tight text-foreground">{title}</Text>
      <Text className="text-body mt-2 max-w-xs text-center text-muted-foreground">
        {description}
      </Text>
      {action ? <View className="mt-5 max-w-full">{action}</View> : null}
    </View>
  );
}
