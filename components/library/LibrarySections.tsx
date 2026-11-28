import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

export function LibrarySections({ selected }: { selected: "originals" | "tailored" }) {
  return (
    <View className="mx-5 mb-5 mt-1 flex-row gap-1 rounded-xl border border-border bg-secondary p-1">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: selected === "originals" }}
        onPress={() => router.navigate("/(tabs)/library/my-cvs")}
        className={cn(
          "min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg border border-transparent px-2 py-1.5 active:bg-accent",
          selected === "originals" && "border border-border bg-card",
        )}
      >
        <Text
          className={cn(
            "text-h6 text-center",
            selected === "originals" ? "text-primary" : "text-muted-foreground",
          )}
        >
          My CVs
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: selected === "tailored" }}
        onPress={() => router.navigate("/(tabs)/library/tailored-cvs")}
        className={cn(
          "min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg border border-transparent px-2 py-1.5 active:bg-accent",
          selected === "tailored" && "border border-border bg-card",
        )}
      >
        <Text
          className={cn(
            "text-h6 text-center",
            selected === "tailored" ? "text-primary" : "text-muted-foreground",
          )}
        >
          Tailored CVs
        </Text>
      </Pressable>
    </View>
  );
}
