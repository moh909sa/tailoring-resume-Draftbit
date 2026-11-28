import { Pressable } from "react-native";
import { setAndroidNavigationBar } from "@/lib/android-navigation-bar";
import LucideIcon from "@/lib/icons/LucideIcon";
import { useColorScheme } from "@/lib/useColorScheme";

export function ThemeToggle() {
  const { isDarkColorScheme, setColorScheme } = useColorScheme();

  function toggleColorScheme() {
    const newColorScheme = isDarkColorScheme ? "light" : "dark";
    setColorScheme(newColorScheme);
    setAndroidNavigationBar(newColorScheme);
  }

  return (
    <Pressable
      onPress={toggleColorScheme}
      accessibilityRole="button"
      accessibilityLabel={isDarkColorScheme ? "Switch to light mode" : "Switch to dark mode"}
      className="h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-transparent active:border-border active:bg-secondary web:hover:border-border web:hover:bg-secondary web:ring-offset-background web:transition-colors web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-ring web:focus-visible:ring-offset-2"
    >
      {isDarkColorScheme ? (
        <LucideIcon name="MoonStar" className="text-foreground" size={23} strokeWidth={1.25} />
      ) : (
        <LucideIcon name="Sun" className="text-foreground" size={24} strokeWidth={1.25} />
      )}
    </Pressable>
  );
}
