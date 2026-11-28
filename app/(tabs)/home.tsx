import { router } from "expo-router";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { Text } from "@/components/ui/text";
import { ThemeToggle } from "@/components/ThemeToggle";
import LucideIcon from "@/lib/icons/LucideIcon";
import { cn } from "@/lib/utils";

const cardFocus =
  "web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-ring web:focus-visible:ring-offset-2 web:ring-offset-background";
const libraryCard =
  "min-w-[132px] flex-1 gap-3 rounded-2xl border border-border bg-card p-4 active:bg-secondary web:hover:bg-secondary";

export default function HomeScreen() {
  const { fontScale } = useWindowDimensions();

  return (
    <AppScreen>
      <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-2">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <View className="h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
            <LucideIcon
              name="Files"
              size={19}
              strokeWidth={1.8}
              className="text-foreground"
            />
          </View>
          <Text className="text-h6 min-w-0 flex-1 text-foreground">AI Resume Tailoring</Text>
        </View>
        <ThemeToggle />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="px-5 pb-8">
        <View className="mb-7 mt-8 gap-3">
          <Text
            accessibilityRole="header"
            className="text-h1 text-foreground"
          >
            Your career,{"\n"}simplified.
          </Text>
          <Text className="text-body max-w-xs text-muted-foreground">
            A little less admin.{"\n"}A little more possibility.
          </Text>
        </View>
        <Pressable
          onPress={() => router.navigate("/(tabs)/tailor")}
          accessibilityRole="button"
          accessibilityLabel="Tailor My CV"
          className={cn(
            "rounded-2xl border border-border bg-card p-5 active:bg-secondary web:hover:bg-secondary",
            cardFocus,
          )}
        >
          <View className="mb-5 flex-row items-center justify-between">
            <View className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-background">
              <LucideIcon
                name="Sparkles"
                size={22}
                strokeWidth={1.8}
                className="text-primary"
              />
            </View>
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <LucideIcon name="ArrowUpRight" size={20} strokeWidth={1.8} className="text-primary-foreground" />
            </View>
          </View>
          <Text className="text-h2 text-foreground">Tailor My CV</Text>
          <Text className="text-body mt-1.5 max-w-xs text-muted-foreground">
            Start with your CV and the role you want.
          </Text>
        </Pressable>
        <View className={cn("mt-3 gap-3", fontScale >= 1.25 ? "flex-col" : "flex-row flex-wrap")}>
          <Pressable
            onPress={() => router.navigate("/(tabs)/library/my-cvs")}
            accessibilityRole="button"
            accessibilityLabel="My CVs. Upload and manage original resumes."
            className={cn(libraryCard, cardFocus)}
          >
            <View className="h-9 w-9 items-center justify-center rounded-lg border border-border bg-background">
              <LucideIcon name="FileText" size={19} strokeWidth={1.8} className="text-foreground" />
            </View>
            <View className="gap-1">
              <Text className="text-h4 text-foreground">My CVs</Text>
              <Text className="text-caption text-muted-foreground">Upload and manage original resumes.</Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => router.navigate("/(tabs)/library/tailored-cvs")}
            accessibilityRole="button"
            accessibilityLabel="Tailored CVs. View previously tailored resumes."
            className={cn(libraryCard, cardFocus)}
          >
            <View className="h-9 w-9 items-center justify-center rounded-lg border border-border bg-background">
              <LucideIcon name="FileCheck" size={19} strokeWidth={1.8} className="text-foreground" />
            </View>
            <View className="gap-1">
              <Text className="text-h4 text-foreground">Tailored CVs</Text>
              <Text className="text-caption text-muted-foreground">View previously tailored resumes.</Text>
            </View>
          </Pressable>
        </View>
        <View className="mt-6 flex-row items-center justify-center gap-2 border-t border-border px-1 pt-4">
          <LucideIcon
            name="LockKeyhole"
            size={13}
            strokeWidth={1.7}
            className="shrink-0 text-muted-foreground"
          />
          <Text className="text-caption shrink text-muted-foreground">
            Your experience. Your private workspace.
          </Text>
        </View>
      </ScrollView>
    </AppScreen>
  );
}
