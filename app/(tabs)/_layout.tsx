import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { useTheme } from "@/theming/ThemeProvider";
import LucideIcon, { type IconName } from "@/lib/icons/LucideIcon";
import { cn } from "@/lib/utils";

function TabGlyph({ name, color, focused }: {
  name: IconName;
  color: ComponentProps<typeof LucideIcon>["color"];
  focused: boolean;
}) {
  return (
    <View className={cn("h-6 w-10 items-center justify-center rounded-lg", focused ? "bg-primary/10" : "bg-card")}>
      <LucideIcon name={name} size={20} color={color} strokeWidth={focused ? 2 : 1.7} />
    </View>
  );
}

export default function TabsLayout() {
  const { theme } = useTheme();
  const tabLabel = theme.typography.tabLabel;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primaryEmphasis,
        tabBarInactiveTintColor: theme.colors.mutedForeground,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: "below-icon",
        tabBarIconStyle: { height: 24 },
        tabBarLabelStyle: {
          fontFamily: tabLabel?.fontFamily,
          fontSize: parseFloat(tabLabel?.fontSize ?? "12"),
          lineHeight: parseFloat(tabLabel?.lineHeight ?? "16"),
          flexShrink: 0,
        },
        tabBarStyle: {
          backgroundColor: theme.colors.card,
          borderTopColor: theme.colors.border,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph name="House" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="tailor"
        options={{
          title: "Tailor",
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph name="Sparkles" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph name="FolderOpen" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "My Account",
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph name="UserRound" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
